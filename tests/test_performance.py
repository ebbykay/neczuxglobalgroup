import unittest
from dataclasses import replace
from decimal import Decimal
from commercial.performance import Period,report,compare
class PerformanceTests(unittest.TestCase):
    def setUp(self):
        self.p=Period(20,10,4,"1000","600","800","100",4,5,4,3,2,10,1,"500")
    def test_commercial(self):
        r=report(self.p);self.assertEqual(r["qualification_percent"],Decimal("50"));self.assertEqual(r["win_percent"],Decimal("40"))
    def test_financial(self):
        r=report(self.p);self.assertEqual(r["operating_surplus"],Decimal("400"));self.assertEqual(r["operating_margin_percent"],Decimal("40"));self.assertEqual(r["cash_collected"],Decimal("800"))
    def test_acquisition(self): self.assertEqual(report(self.p)["customer_acquisition_cost"],Decimal("25"))
    def test_delivery(self): self.assertEqual(report(self.p)["on_time_percent"],Decimal("80"))
    def test_research(self): self.assertEqual(report(self.p)["research_completion_percent"],Decimal("66.67"))
    def test_product(self):
        r=report(self.p);self.assertEqual(r["subscriber_churn_percent"],Decimal("10"));self.assertEqual(r["monthly_recurring_revenue"],Decimal("500"))
    def test_zero_denominator(self): self.assertIsNone(report(replace(self.p,leads=0,qualified=0,won=0))["win_percent"])
    def test_invalid_cohort(self):
        with self.assertRaises(ValueError): report(replace(self.p,won=11))
    def test_invalid_count(self):
        with self.assertRaises(ValueError): report(replace(self.p,leads=True))
    def test_target_higher(self): self.assertEqual(compare(Decimal("40"),Decimal("50"),"higher")["status"],"below_target")
    def test_target_lower(self): self.assertEqual(compare(Decimal("10"),Decimal("15"),"lower")["status"],"met")
    def test_missing(self): self.assertEqual(compare(None,Decimal("10"),"higher")["status"],"unavailable")
