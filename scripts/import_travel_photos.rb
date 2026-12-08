#!/usr/bin/env ruby
# frozen_string_literal: true

require "fileutils"
require "open3"
require "rbconfig"
require "rexml/document"
require "tmpdir"
require "time"
require "yaml"

def command_available?(command)
  ENV.fetch("PATH", "").split(File::PATH_SEPARATOR).any? do |directory|
    File.executable?(File.join(directory, command))
  end
end

def normalize_photo(source, destination)
  if File.extname(source).downcase == ".heic"
    abort("Missing required HEIC decoder: heif-convert") unless command_available?("heif-convert")

    system("heif-convert", source, destination, out: File::NULL, err: File::NULL) || abort("Could not decode #{File.basename(source)}")
  else
    system("sips", "-Z", "2400", "-s", "format", "jpeg", source, "--out", destination, out: File::NULL) || abort("Could not read #{File.basename(source)}")
  end

  dimensions = image_property(destination, "width")
  abort("Generated image is unreadable: #{File.basename(source)}") if dimensions.empty?
end

def image_property(path, property)
  value, status = Open3.capture2("identify", "-quiet", "-format", "%[#{property}]", path)
  status.success? ? value.strip : ""
end

def exif_number(value)
  numerator, denominator = value.to_s.strip.split("/", 2).map(&:to_f)
  return numerator if denominator.nil? || denominator.zero?

  numerator / denominator
end

def gps_decimal(value, reference)
  parts = value.to_s.split(/,\s*/).map { |part| exif_number(part) }
  return nil unless parts.length >= 3

  decimal = parts[0] + (parts[1] / 60.0) + (parts[2] / 3600.0)
  %w[S W].include?(reference.to_s.upcase) ? -decimal : decimal
end

def normalized_capture_time(value, offset)
  return nil if value.empty?

  pattern = "%Y:%m:%d %H:%M:%S"
  time = Time.strptime(value, pattern)
  offset.empty? ? time.strftime("%Y-%m-%dT%H:%M:%S") : Time.strptime("#{value} #{offset}", "#{pattern} %:z").iso8601
rescue ArgumentError
  value
end

def xmp_value(document, name)
  REXML::XPath.each(document, "//*") do |element|
    element.attributes.each_attribute do |attribute|
      return attribute.value.strip if attribute.expanded_name.split(":").last == name && !attribute.value.to_s.strip.empty?
    end
    return element.text.to_s.strip if element.expanded_name.split(":").last == name && !element.text.to_s.strip.empty?
  end
  ""
end

def xmp_coordinate(value)
  return nil if value.to_s.empty?

  hemisphere = value.to_s[/[NSEW]\s*\z/i]&.upcase
  numbers = value.to_s.scan(/-?\d+(?:\.\d+)?/).map(&:to_f)
  return nil if numbers.empty?

  decimal = numbers[0].abs
  decimal += numbers[1] / 60.0 if numbers[1]
  decimal += numbers[2] / 3600.0 if numbers[2]
  negative = numbers[0].negative? || %w[S W].include?(hemisphere)
  negative ? -decimal : decimal
end

def sidecar_metadata(path)
  basename = File.basename(path, File.extname(path))
  sidecar = Dir.glob(File.join(File.dirname(path), "#{basename}.[xX][mM][pP]")).first
  return {} unless sidecar

  document = REXML::Document.new(File.read(sidecar))
  captured = xmp_value(document, "DateTimeOriginal")
  captured = xmp_value(document, "CreateDate") if captured.empty?
  city = xmp_value(document, "City")
  region = xmp_value(document, "State")
  country = xmp_value(document, "Country")
  latitude = xmp_coordinate(xmp_value(document, "GPSLatitude"))
  longitude = xmp_coordinate(xmp_value(document, "GPSLongitude"))

  metadata = { "taken_at" => captured.empty? ? nil : captured }
  location = [city, region, country].reject(&:empty?).uniq.join(", ")
  metadata["location"] = location unless location.empty?
  metadata["latitude"] = latitude.round(6) if latitude
  metadata["longitude"] = longitude.round(6) if longitude
  metadata.compact
rescue REXML::ParseException => error
  warn "Could not read Apple Photos sidecar #{sidecar}: #{error.message}"
  {}
end

def photo_metadata(path)
  captured = image_property(path, "EXIF:DateTimeOriginal")
  captured = image_property(path, "EXIF:DateTimeDigitized") if captured.empty?
  offset = image_property(path, "EXIF:OffsetTimeOriginal")

  latitude = gps_decimal(image_property(path, "EXIF:GPSLatitude"), image_property(path, "EXIF:GPSLatitudeRef"))
  longitude = gps_decimal(image_property(path, "EXIF:GPSLongitude"), image_property(path, "EXIF:GPSLongitudeRef"))
  city = image_property(path, "IPTC:2:90")
  region = image_property(path, "IPTC:2:95")
  country = image_property(path, "IPTC:2:101")
  location = [city, region, country].reject(&:empty?).uniq.join(", ")

  metadata = { "taken_at" => normalized_capture_time(captured, offset) }
  metadata["location"] = location unless location.empty?
  metadata["latitude"] = latitude.round(6) if latitude
  metadata["longitude"] = longitude.round(6) if longitude
  sidecar_metadata(path).merge(metadata.compact)
end

source_dir, trip_slug = ARGV
abort('Usage: ruby scripts/import_travel_photos.rb "/path/to/album" trip-slug') unless source_dir && trip_slug
abort("Album folder not found: #{source_dir}") unless Dir.exist?(source_dir)
abort("Trip slug must use lowercase letters, numbers, and single hyphens.") unless trip_slug.match?(/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/)

project_dir = File.expand_path("..", __dir__)
target_dir = File.join(project_dir, "img", "travel", trip_slug)
metadata_file = File.join(project_dir, "_data", "travel_photo_metadata.yml")
extensions = %w[.jpg .jpeg .png .heic .webp]
photos = Dir.children(source_dir)
  .select { |name| extensions.include?(File.extname(name).downcase) }

abort("No supported photographs found in #{source_dir}") if photos.empty?
if Dir.exist?(target_dir) && Dir.glob(File.join(target_dir, "*-1200.webp")).any?
  abort("A photo dump already exists at #{target_dir}. Use a new slug or move the existing dump first.")
end

%w[sips cwebp identify].each do |command|
  abort("Missing required image tool: #{command}") unless command_available?(command)
end

records = photos.map do |filename|
  metadata = photo_metadata(File.join(source_dir, filename))
  { "original" => filename }.merge(metadata)
end
records.sort_by! { |record| [record["taken_at"] || "9999", record["original"].downcase] }

FileUtils.mkdir_p(target_dir)
Dir.mktmpdir("travel-import") do |temporary_dir|
  records.each_with_index do |record, index|
    photo_id = format("%03d", index + 1)
    filename = record.delete("original")
    record["id"] = photo_id
    source = File.join(source_dir, filename)
    normalized = File.join(temporary_dir, "#{photo_id}.jpg")
    normalize_photo(source, normalized)
    [640, 1200, 1800].each do |width|
      output = File.join(target_dir, "#{photo_id}-#{width}.webp")
      system("cwebp", "-quiet", "-q", "76", "-m", "6", "-resize", width.to_s, "0", normalized, "-o", output) || abort("Could not optimize #{filename}")
    end
  end
end

all_metadata = File.exist?(metadata_file) ? YAML.safe_load(File.read(metadata_file), aliases: true) : {}
all_metadata = {} unless all_metadata.is_a?(Hash)
all_metadata[trip_slug] = records
File.write(metadata_file, all_metadata.to_yaml(line_width: -1))

system(RbConfig.ruby, File.join(project_dir, "scripts", "index_travel_photos.rb")) || abort("Could not update the photo manifest")
located = records.count { |record| record["location"] || (record["latitude"] && record["longitude"]) }
dated = records.count { |record| record["taken_at"] }
puts "Imported #{records.size} photographs into img/travel/#{trip_slug}."
puts "Preserved capture time for #{dated} and location for #{located} photographs."
