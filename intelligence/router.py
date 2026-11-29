"""Read-only deterministic assistant tool router; no LLM or external actions."""
from dataclasses import dataclass
from types import MappingProxyType
from commercial.pricing import estimate, profitability, break_even
from commercial.product import evaluate

@dataclass(frozen=True)
class Tool:
    permission: str
    function: object
    fields: frozenset
    required: frozenset

TOOLS=MappingProxyType({
    "price":Tool("commercial.calculate",estimate,frozenset(("hours","hourly_cost","external","overhead","contingency","margin")),frozenset(("hours","hourly_cost"))),
    "profit":Tool("commercial.calculate",profitability,frozenset(("price","cost")),frozenset(("price","cost"))),
    "break_even":Tool("finance.calculate",break_even,frozenset(("fixed_cost","price","variable_cost")),frozenset(("fixed_cost","price","variable_cost"))),
    "product":Tool("research.evaluate",evaluate,frozenset(("build_cost","monthly_fixed","monthly_price","monthly_variable","customers","months","evidence")),frozenset(("build_cost","monthly_fixed","monthly_price","monthly_variable","customers","months","evidence")))
})

def execute(name, arguments, permissions):
    """Permissions must be supplied by trusted application code, never model output."""
    if not isinstance(name,str) or name not in TOOLS: raise ValueError("Unknown tool")
    tool=TOOLS[name]
    if not isinstance(permissions,frozenset) or tool.permission not in permissions:
        raise PermissionError("Tool permission required")
    if not isinstance(arguments,dict) or not tool.required<=arguments.keys() or not arguments.keys()<=tool.fields:
        raise ValueError("Invalid tool arguments")
    return {"tool":name,"mode":"calculation_only","result":tool.function(**arguments)}
