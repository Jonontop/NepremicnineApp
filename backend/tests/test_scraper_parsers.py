"""Offline parser tests for scrapers that had no tests (solterra, simobilia, siol, abc).

No network: each scraper's `_get_soup` is replaced with an in-memory HTML page.
"""

import pytest
from bs4 import BeautifulSoup


class FakeSoupScraper:
    """Mixin: return fixture soup for the first page, None for later pages."""

    def _get_soup(self, url):
        if getattr(self, "_served", False):
            return None
        self._served = True
        return self._fixture_soup

    def _reset(self, html):
        self._served = False
        self._fixture_soup = BeautifulSoup(html, "html.parser")


def test_solterra_parses_card():
    from scrapers.solterra import SolTerraScraper

    html = """
    <div class="es-listing">
      <div class="es-col-view">
        <h2>OTLICA, 37.4 m2 – prodaja, hiša, samostojna</h2>
        <span class="es-price">199.000 €</span>
        <a href="/nepremicnine/oglas-1/">Poglej</a>
        <img src="https://solterra.si/img/1.jpg">
        <p>Letnik 2005</p>
      </div>
      <div class="es-col-view">
        <h2>LJUBLJANA, 55 m2 – oddaja, stanovanje</h2>
        <span class="es-price">800 €/mesec</span>
        <a href="/nepremicnine/oglas-2/">Poglej</a>
        <img src="https://solterra.si/img/2.jpg">
      </div>
    </div>
    """

    class Scraper(FakeSoupScraper, SolTerraScraper):
        pass

    scraper = Scraper()
    scraper._reset(html)
    sale = scraper.scrape(buy=True)
    assert len(sale) == 1
    item = sale[0]
    assert item["site"] == "solterra"
    assert item["status"] == "prodaja"
    assert item["location"] == "OTLICA"
    assert item["area"] == 37.4
    assert item["price"] == 199000
    assert item["link"] == "/nepremicnine/oglas-1/"
    assert item["image"] == "https://solterra.si/img/1.jpg"
    assert item["leto_izgradnje"] == 2005

    scraper._reset(html)
    rent = scraper.scrape(buy=False)
    assert len(rent) == 1
    assert rent[0]["status"] == "oddaja"
    assert rent[0]["price"] == 800


def test_simobilia_parses_property_div():
    from scrapers.simobilia import SimobiliaScraper

    html = """
    <div class="property">
      <span class="status">Prodaja</span>
      <h2 class="property-title">Stanovanje, Ljubljana</h2>
      <span class="price">250.000 €</span>
      <div class="property-meta">Površina 78,5 m2 Leto izgradnje 2005</div>
      <a href="/si/nepremicnine/oglas-1">Poglej</a>
      <img src="/images/1.jpg">
    </div>
    <div class="property">
      <span class="status">Oddaja</span>
      <h2 class="property-title">Stanovanje, Maribor</h2>
      <span class="price">650 €</span>
      <a href="/si/nepremicnine/oglas-2">Poglej</a>
    </div>
    """

    class Scraper(FakeSoupScraper, SimobiliaScraper):
        pass

    scraper = Scraper()
    scraper._reset(html)
    sale = scraper.scrape(buy=True)
    assert len(sale) == 1
    item = sale[0]
    assert item["site"] == "simobilia"
    assert item["status"] == "Prodaja"
    assert item["location"] == "Ljubljana"
    assert item["area"] == 78.5
    assert item["price"] == 250000
    assert item["leto_izgradnje"] == 2005
    assert item["link"] == "https://www.simobilia.si/si/nepremicnine/oglas-1"
    assert item["image"] == "https://www.simobilia.si/images/1.jpg"

    scraper._reset(html)
    rent = scraper.scrape(buy=False)
    assert len(rent) == 1
    assert rent[0]["status"] == "Oddaja"
    assert rent[0]["price"] == 650


def test_siol_parses_listing_and_sets_status(monkeypatch):
    import scrapers.siol as siol_module
    from scrapers.siol import SiolScraper

    html = """
    <div class="item">
      <a class="list-thumb" href="/oglas/1">
        <img src="https://nepremicnine.siol.net/img/1.jpg">
      </a>
      <span class="for-what">Stanovanje</span>
      <div class="list-price">150.000 €</div>
      <p class="list-text"><span>Stanovanje</span></p>
      <div class="address-text">Ljubljana</div>
      <div class="list-meta">65 m2, leto 2010</div>
    </div>
    <div class="item">
      <a class="list-thumb" href="/oglas/2">
        <img src="https://nepremicnine.siol.net/img/2.jpg">
      </a>
      <span class="for-what">Stanovanje</span>
      <div class="list-price">1.250 €/mesec</div>
      <p class="list-text"><span>Stanovanje</span></p>
      <div class="address-text">Maribor</div>
      <div class="list-meta">55 m2</div>
    </div>
    """

    class Scraper(FakeSoupScraper, SiolScraper):
        pass

    monkeypatch.setattr(siol_module.time, "sleep", lambda *_args, **_kwargs: None)
    scraper = Scraper()
    scraper._reset(html)
    result = scraper.scrape(buy=True)

    # The first category (stanovanje) returns both cards; all later categories
    # and pages return None because the fixture is served only once.
    assert len(result) == 2
    sale, rent_seen_in_buy = result
    assert sale["site"] == "siol-nepremicnine"
    assert sale["price"] == 150000
    assert sale["location"] == "Ljubljana"
    assert sale["area"] == 65
    assert sale["type"] == "Stanovanje"
    assert sale["link"] == "https://nepremicnine.siol.net/oglas/1"
    assert sale["leto_izgradnje"] == 2010
    # A monthly price is marked as rent even in the buy pass.
    assert rent_seen_in_buy["status"] == "Oddaja"
    assert rent_seen_in_buy["price"] == 1250
    assert rent_seen_in_buy["area"] == 55


@pytest.mark.parametrize(
    ("buy", "expected_status"),
    [(True, "Prodamo"), (False, "Prodamo")],
)
def test_abc_scraper_parses_card_status(buy, expected_status):
    from scrapers.abcnepremicnine import AbcScraper

    html = """
    <div class="holder">
      <ul class="more-info">
        <li><span class="qty">Prodamo</span></li>
        <li><span class="qty">55 m2</span></li>
        <li><span class="oglasCena"><strong>199.000 EUR</strong></span></li>
      </ul>
      <div class="prop-title"><h1>Ljubljana</h1><h3>stanovanje</h3></div>
      <div class="overlay" style="background-image: url('/p/elementi/x.png')"></div>
      <div class="overlayw"><a href="/oglas/1.html">x</a></div>
    </div>
    """

    class Scraper(FakeSoupScraper, AbcScraper):
        pass

    scraper = Scraper()
    scraper._reset(html)
    result = scraper.scrape(buy=buy)
    assert len(result) == 1
    assert result[0]["status"] == expected_status
    assert result[0]["price"] == 199000
    assert result[0]["location"] == "Ljubljana"
    assert result[0]["area"] == 55.0
    assert result[0]["link"] == "https://www.abc-nepremicnine.si/oglas/1.html"
