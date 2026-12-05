# frozen_string_literal: true

# The post archive moved from /page/N/ to /blog/pageN/ when the home page
# became a profile page. Keep the old archive URLs working: each gets a page
# with redirect_to, which jekyll-redirect-from turns into a redirect and lists
# in redirects.json. Runs before that plugin's generator.
module LegacyPaginationRedirects
  class Generator < Jekyll::Generator
    safe true
    priority :high

    def generate(site)
      per_page = site.config["paginate"].to_i
      return if per_page <= 0

      pages = (site.posts.docs.size.to_f / per_page).ceil
      (2..pages).each do |number|
        page = Jekyll::PageWithoutAFile.new(site, site.source, "page/#{number}", "index.html")
        page.content = ""
        page.data["redirect_to"] = "/blog/page#{number}/"
        page.data["sitemap"] = false
        site.pages << page
      end
    end
  end
end
