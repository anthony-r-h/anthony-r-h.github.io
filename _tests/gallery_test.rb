require_relative '../scripts/ruby-glob-compat'
require 'jekyll'
require_relative '../_plugins/tags/gallery'

def assert(condition, message)
  raise message unless condition
end

site = Jekyll::Site.new(Jekyll.configuration(
  'source' => File.expand_path('..', __dir__), 'plugins_dir' => [], 'quiet' => true
))
converter = site.find_converter_instance(Jekyll::Converters::Markdown)

def render_gallery(site, converter, caption)
  items = [{ 'image' => '/example.jpg', 'caption' => caption }]
  template = Liquid::Template.parse("{% gallery %}\n#{items.to_yaml}{% endgallery %}")
  converter.convert(template.render!({}, registers: { site: site }))
end

checks = {
  'inline formatting and plain-text fallback alt survive the post conversion' => lambda do
    html = render_gallery(site, converter, '**Bold**, *italic*, `HND-01`, [link](/about/)')
    ['<strong>Bold</strong>', '<em>italic</em>',
     '<a href="/about/">link</a>', 'alt="Bold, italic, HND-01, link"'].each do |expected|
      assert(html.include?(expected), "Missing #{expected}")
    end
    assert(html.match?(%r{<code\b[^>]*>HND-01</code>}), 'Missing code-formatted HND-01')
  end,
  'multiple paragraphs remain inside a balanced caption' => lambda do
    html = render_gallery(site, converter, "First paragraph.\n\nSecond **paragraph**.")
    caption = html[/<figcaption\b[^>]*>(.*?)<\/figcaption>/m, 1]
    assert(caption, 'Caption closing tag was lost')
    assert(caption.scan('<p>').length == 2 && caption.scan('</p>').length == 2,
           'Caption paragraphs are unbalanced')
    assert(caption.include?('<p>First paragraph.</p>'), 'First paragraph was unwrapped')
    assert(caption.include?('<p>Second <strong>paragraph</strong>.</p>'), 'Second paragraph was damaged')
    assert(!html.include?('&lt;/'), 'Closing HTML tags became visible text')
  end,
  'paragraphs and lists retain their block boundaries' => lambda do
    html = render_gallery(site, converter, "Before.\n\n- First\n- Second\n\nAfter.")
    caption = html[/<figcaption\b[^>]*>(.*?)<\/figcaption>/m, 1]
    assert(caption && caption.include?('<p>Before.</p>') && caption.include?('<p>After.</p>'),
           'Paragraphs around the list were damaged')
    assert(caption.include?('<ul>') && caption.include?('</ul>') && caption.scan('<li>').length == 2,
           'Caption list was damaged')
    assert(!html.include?('&lt;/'), 'Closing HTML tags became visible text')
  end,
  'empty captions remain omitted' => lambda do
    html = render_gallery(site, converter, '')
    assert(!html.include?('<figcaption'), 'Empty caption was rendered')
  end
}

checks.each do |name, check|
  check.call
  puts "PASS: #{name}"
end
puts "#{checks.length} checks passed."
