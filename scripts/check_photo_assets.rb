#!/usr/bin/env ruby
# frozen_string_literal: true

require "open3"

root = File.expand_path("..", __dir__)
photo_roots = [File.join(root, "img", "travel"), File.join(root, "img", "foodie")]
expected_sizes = %w[640 1200 1800]
errors = []

photo_roots.each do |photo_root|
  next unless Dir.exist?(photo_root)

  Dir.children(photo_root).sort.each do |collection|
    directory = File.join(photo_root, collection)
    next unless File.directory?(directory)

    identifiers = Dir.glob(File.join(directory, "*-640.webp")).map do |filename|
      File.basename(filename).sub(/-640\.webp\z/, "")
    end

    identifiers.each do |identifier|
      expected_sizes.each do |size|
        image = File.join(directory, "#{identifier}-#{size}.webp")
        unless File.exist?(image)
          errors << "Missing #{image.sub("#{root}/", "")}"
          next
        end

        dimensions, status = Open3.capture2("identify", "-quiet", "-format", "%wx%h", image)
        errors << "Unreadable #{image.sub("#{root}/", "")}" unless status.success? && dimensions.match?(/\A\d+x\d+\z/)
      end
    end
  end
end

abort(errors.join("\n")) unless errors.empty?

puts "Photo assets are complete and readable."
