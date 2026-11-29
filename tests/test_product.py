import unittest
from decimal import Decimal
from commercial.product import evaluate,GATES
class ProductTests(unittest.TestCase):
    def calc(self,**kw):
        a=dict(build_cost="3000",monthly_fixed="300",monthly_price="100",monthly_variable="20",customers=10,months=12,evidence={k:"verified" for k in GATES})
        a.update(kw);return evaluate(**a)
    def test_economics(self):
        r=self.calc()
        self.assertEqual(r["monthly_surplus"],Decimal("500"))
        self.assertEqual(r["horizon_net"],Decimal("3000"))
        self.assertEqual(r["payback_months"],6)
        self.assertEqual(r["operating_break_even_customers"],4)
        self.assertEqual(r["horizon_recovery_customers"],7)
    def test_review(self): self.assertEqual(self.calc()["status"],"review")
    def test_unknown(self): self.assertEqual(self.calc(evidence={})["status"],"research")
    def test_failed(self): self.assertEqual(self.calc(evidence={"legal":"failed"})["status"],"blocked")
    def test_loss(self): self.assertEqual(self.calc(customers=1)["status"],"revise")
    def test_no_contribution(self): self.assertIsNone(self.calc(monthly_variable="100")["operating_break_even_customers"])
    def test_horizon(self): self.assertEqual(self.calc(months=2)["status"],"revise")
    def test_invalid_count(self):
        with self.assertRaises(ValueError): self.calc(customers=True)
    def test_invalid_evidence(self):
        with self.assertRaises(ValueError): self.calc(evidence={"demand":"maybe"})
    def test_precision(self):
        with self.assertRaises(ValueError): self.calc(monthly_price="100.001")
