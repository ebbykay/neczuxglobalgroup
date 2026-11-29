"""Pure commercial workflow preparation; no external actions or approval authority."""
from commercial.opportunity import assess
from commercial.quotation import draft, customer_view

def prepare(evidence, quote_inputs, *, lawful, feasible, permissions):
    if not isinstance(permissions,frozenset) or "commercial.prepare" not in permissions:
        raise PermissionError("Commercial preparation permission required")
    assessment=assess(evidence,lawful=lawful,feasible=feasible)
    result={"assessment":assessment,"status":assessment["status"],"quotation":None}
    if assessment["status"]!="priority":
        return result
    allowed={"reference","scope","exclusions","acceptance_criteria","issued","expires","lines","margin"}
    required=allowed-{"margin"}
    if not isinstance(quote_inputs,dict) or not required<=quote_inputs.keys() or not quote_inputs.keys()<=allowed:
        raise ValueError("Invalid quotation inputs")
    quote=draft(**quote_inputs)
    result.update(status="review_required",quotation=customer_view(quote),
                  internal={"cost":str(quote.cost),"profit":str(quote.profit)},
                  next_action="human_review")
    return result
