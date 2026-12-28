import pytest

from scrapers import normalizers as nz


@pytest.mark.parametrize(
    ("raw", "base", "expected"),
    [
        ("https://cdn.example.si/a.jpg", "", "https://cdn.example.si/a.jpg"),
        ("https:/p/elementi/no_image_new.png", "", "https://www.abc-nepremicnine.si/p/elementi/no_image_new.png"),
        ("/p/elementi/x.png", "https://www.abc-nepremicnine.si", "https://www.abc-nepremicnine.si/p/elementi/x.png"),
        ("//cdn.example.si/a.jpg", "", "https://cdn.example.si/a.jpg"),
        ("https://slike.nepremicnine.si21.com/images/1.jpg", "", ""),
        ("https://slike.nepremicnine.si21.com/images/1.jpg?v=1", "", ""),
        ("", "", ""),
        (None, "", ""),
        ("not-a-url", "", ""),
        ("/relative.jpg", "", ""),
    ],
)
def test_normalize_image_url(raw, base, expected):
    assert nz.normalize_image_url(raw, base) == expected


def test_abc_scraper_builds_absolute_image_url():
    """A card with style background-image: url('/p/elementi/x.png') gets a real host."""
    from bs4 import BeautifulSoup
    from scrapers.abcnepremicnine import AbcScraper

    html = """
    <div class="holder">
      <ul class="more-info">
        <li><span class="qty">Prodamo</span></li>
        <li><span class="qty">55 m2</span></li>
        <li class="info-label"><span class="qty">Letnik 2005</span></li>
        <li><span class="oglasCena"><strong>199.000 EUR</strong></span></li>
      </ul>
      <div class="prop-title"><h1>Ljubljana</h1><h3>stanovanje</h3></div>
      <div class="overlay" style="background-image: url('/p/elementi/x.png')"></div>
      <div class="overlayw"><a href="/oglas/1.html">x</a></div>
    </div>
    """
    soup = BeautifulSoup(html, "html.parser")

    class FakeScraper(AbcScraper):
        min_delay = max_delay = 0

        def _get_soup(self, url):
            if url.endswith("/prodaja.k1/stanovanje.v1"):
                return soup
            return None

    result = FakeScraper().scrape(buy=True)
    assert len(result) == 1
    assert result[0]["image"] == "https://www.abc-nepremicnine.si/p/elementi/x.png"
