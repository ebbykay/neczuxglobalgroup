import unittest
from datetime import date
from commercial.workflow import prepare
from commercial.opportunity import Evidence,WEIGHTS
from commercial.quotation import Line
class WorkflowTests(unittest.TestCase):
    def run_flow(self,**kw):
        a=dict(evidence={k:Evidence(5,"Synthetic") for k in WEIGHTS},quote_inputs=dict(reference="DEMO-1",scope="Report",exclusions="Hosting",acceptance_criteria="Reconcile",issued=date(2026,11,29),expires=date(2026,12,5),lines=[Line("Build","10","40")]),lawful=True,feasible=True,permissions=frozenset({"commercial.prepare"}))
        a.update(kw);return prepare(**a)
    def test_priority(self):
        r=self.run_flow()
        self.assertEqual(r["status"],"review_required")
        self.assertEqual(r["quotation"]["price"],"571.43")
        self.assertEqual(r["internal"]["profit"],"171.43")
    def test_missing_evidence(self):
        r=self.run_flow(evidence={},quote_inputs=None)
        self.assertEqual(r["status"],"research")
        self.assertIsNone(r["quotation"])
    def test_blocked(self):
        self.assertEqual(self.run_flow(lawful=False,quote_inputs=None)["status"],"blocked")
    def test_infeasible(self):
        self.assertIsNone(self.run_flow(feasible=False)["quotation"])
    def test_qualification(self):
        e={k:Evidence(5,"Synthetic") for k in WEIGHTS};e["budget"]=Evidence(1,"Synthetic")
        self.assertEqual(self.run_flow(evidence=e)["status"],"qualify")
    def test_denied(self):
        with self.assertRaises(PermissionError): self.run_flow(permissions=frozenset())
    def test_bad_inputs(self):
        with self.assertRaises(ValueError): self.run_flow(quote_inputs={})
    def test_no_approval(self):
        r=self.run_flow()
        self.assertEqual(r["quotation"]["status"],"draft")
        self.assertEqual(r["next_action"],"human_review")
        self.assertNotIn("profit",r["quotation"])
