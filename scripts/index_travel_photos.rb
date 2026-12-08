#!/usr/bin/env ruby
# frozen_string_literal: true

require "yaml"

root = File.expand_path("..", __dir__)
photo_root = File.join(root, "img", "travel")
output = File.join(root, "_data", "travel_photos.yml")
metadata_file = File.join(root, "_data", "travel_photo_metadata.yml")
metadata = File.exist?(metadata_file) ? YAML.safe_load(File.read(metadata_file), aliases: true) : {}
metadata = {} unless metadata.is_a?(Hash)
manifest = Dir.glob(File.join(photo_root, "*"))
  .select { |path| File.directory?(path) }
  .sort
  .to_h do |directory|
    photo_ids = Dir.children(directory)
      .grep(/-1200\.webp\z/i)
      .map { |name| name.sub(/-1200\.webp\z/i, "") }
      .sort_by(&:downcase)
    trip_metadata = Array(metadata[File.basename(directory)])
    photos = photo_ids.map do |photo_id|
      record = trip_metadata.find { |item| item.is_a?(Hash) && item["id"] == photo_id }
      record ? record : { "id" => photo_id }
    end
    [File.basename(directory), photos]
  end
  .reject { |_slug, photos| photos.empty? }

File.write(output, manifest.to_yaml(line_width: -1))
puts "Indexed #{manifest.values.sum(&:size)} photographs across #{manifest.size} travel dumps."
