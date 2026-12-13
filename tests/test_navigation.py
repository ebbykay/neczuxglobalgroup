"""Keep the static site navigation consistent across entry points."""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Navigation(unittest.TestCase):
    def test_public_pages(self):
        home = (ROOT / 'index.html').read_text()
        footer = re.search(r'<footer.*?</footer>', home, re.S)[0]
        self.assertEqual(re.findall(r'<nav aria-label="(.*?)">', footer), ['Company', 'Explore'])
        self.assertEqual(re.findall(r'>([^<>]+)</a>', footer), [
            'Home', 'About', 'Divisions', 'Shop', 'Contact', 'Admin',
            'Portfolio', 'Insights', 'Partnerships', 'Contact'])
        for path in ROOT.glob('*.html'):
            if path.name == 'operating-system.html':  # standalone synthetic demo
                continue
            with self.subTest(page=path.name):
                html = path.read_text()
                self.assertIn(footer, html)
                header = re.search(r'<header.*?</header>', html, re.S)[0]
                self.assertEqual(re.findall(r'<li[^>]*><a [^>]*>(.*?)</a>', header),
                                 ['Home', 'About', 'Divisions', 'Shop', 'Contact'])
                submenu = re.search(r'id="division-links" hidden>(.*?)</div>', header, re.S)[1]
                self.assertEqual(re.findall(r'href="(.*?)"', submenu), [
                    'strategy.html', 'systems.html', 'studio.html', 'academy-network.html'])
