"""Public research metadata validation; never store confidential research here."""
from dataclasses import dataclass
from datetime import date
import re

STAGES=("concept","protocol","experiment","evaluation","pilot","release")
GATES={
"protocol":("question","hypothesis","method","metric","baseline","risk_review"),
"experiment":("data_provenance","data_rights","reproduction_plan","protocol_review"),
"evaluation":("artifact_hash","results","limitations","reproduction_evidence"),
"pilot":("evaluation_review","ip_review","commercial_evidence","pilot_safety"),
"release":("pilot_acceptance","security_review","release_approval")
}
@dataclass(frozen=True)
class Study:
    identifier: str
    stage: str="concept"
    def __post_init__(self):
        if not isinstance(self.identifier,str) or not re.fullmatch(r"NR-[0-9]{4}-[0-9]{3,}",self.identifier) or self.stage not in STAGES:
            raise ValueError("Invalid study identifier or stage")

def advance(study,target,evidence):
    if type(study) is not Study or target not in GATES or STAGES.index(target)!=STAGES.index(study.stage)+1:
        raise ValueError("Only adjacent forward transitions allowed")
    if not isinstance(evidence,dict): raise ValueError("Evidence mapping required")
    missing=[k for k in GATES[target] if not isinstance(evidence.get(k),str) or not evidence[k].strip() or len(evidence[k])>2000]
    if missing: raise ValueError("Missing or invalid evidence: "+", ".join(missing))
    if target=="evaluation" and not re.fullmatch(r"[0-9a-f]{64}",evidence["artifact_hash"]):
        raise ValueError("SHA-256 digest required")
    return Study(study.identifier,target)

def experiment_manifest(study,run_date,code_sha,data_sha,seed,command,environment):
    if type(study) is not Study or study.stage!="experiment" or type(run_date) is not date:
        raise ValueError("Experiment-stage study and date required")
    if not isinstance(code_sha,str) or not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}",code_sha):
        raise ValueError("Invalid code revision")
    if not isinstance(data_sha,str) or not re.fullmatch(r"[0-9a-f]{64}",data_sha):
        raise ValueError("Invalid dataset digest")
    if type(seed) is not int or not 0<=seed<2**32: raise ValueError("Invalid seed")
    if any(not isinstance(x,str) or not x.strip() or len(x)>2000 for x in (command,environment)):
        raise ValueError("Command and environment required")
    return {"study":study.identifier,"date":run_date.isoformat(),"code_sha":code_sha,"data_sha256":data_sha,"seed":seed,"command":command,"environment":environment}
