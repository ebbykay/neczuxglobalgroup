import unittest
from datetime import date
from research.protocol import Study,advance,experiment_manifest,GATES,STAGES
class ResearchTests(unittest.TestCase):
    def evidence(self,target):
        e={k:"synthetic evidence" for k in GATES[target]}
        if target=="evaluation": e["artifact_hash"]="a"*64
        return e
    def test_lifecycle(self):
        s=Study("NR-2026-001")
        for stage in STAGES[1:]: s=advance(s,stage,self.evidence(stage))
        self.assertEqual(s.stage,"release")
    def test_missing(self):
        with self.assertRaises(ValueError): advance(Study("NR-2026-001"),"protocol",{})
    def test_skip(self):
        with self.assertRaises(ValueError): advance(Study("NR-2026-001"),"pilot",self.evidence("pilot"))
    def test_invalid_id(self):
        with self.assertRaises(ValueError): Study("bad")
    def test_bad_hash(self):
        e=self.evidence("evaluation");e["artifact_hash"]="bad"
        with self.assertRaises(ValueError): advance(Study("NR-2026-001","experiment"),"evaluation",e)
    def manifest(self,**kw):
        args=dict(study=Study("NR-2026-001","experiment"),run_date=date(2026,11,29),code_sha="a"*40,data_sha="b"*64,seed=42,command="python demo.py",environment="Python 3.12")
        args.update(kw);return experiment_manifest(**args)
    def test_manifest(self): self.assertEqual(self.manifest()["seed"],42)
    def test_seed(self):
        with self.assertRaises(ValueError): self.manifest(seed=True)
    def test_data_hash(self):
        with self.assertRaises(ValueError): self.manifest(data_sha="bad")
    def test_wrong_stage(self):
        with self.assertRaises(ValueError): self.manifest(study=Study("NR-2026-001"))
    def test_environment(self):
        with self.assertRaises(ValueError): self.manifest(environment=" ")
