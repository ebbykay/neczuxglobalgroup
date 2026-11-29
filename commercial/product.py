"""Deterministic product unit economics and evidence gates, not investment advice."""
from decimal import Decimal, localcontext, ROUND_CEILING
from commercial.planning import money
GATES=("demand","technical","data_rights","security","legal","delivery")
def evaluate(build_cost, monthly_fixed, monthly_price, monthly_variable, customers, months, evidence):
    if type(customers) is not int or not 0<=customers<=1000000 or type(months) is not int or not 1<=months<=60:
        raise ValueError("Invalid customer count or horizon")
    if not isinstance(evidence,dict) or not set(evidence)<=set(GATES) or any(v not in ("verified","unknown","failed") for v in evidence.values()):
        raise ValueError("Invalid evidence status")
    with localcontext() as ctx:
        ctx.prec=40
        build,fixed,price,var=map(money,(build_cost,monthly_fixed,monthly_price,monthly_variable))
        contribution=price-var
        monthly=customers*contribution-fixed
        net=monthly*months-build
        minimum=int((fixed/contribution).to_integral_value(rounding=ROUND_CEILING)) if contribution>0 else None
        recovery=int(((fixed+build/months)/contribution).to_integral_value(rounding=ROUND_CEILING)) if contribution>0 else None
        payback=int((build/monthly).to_integral_value(rounding=ROUND_CEILING)) if monthly>0 else (0 if build==0 else None)
        if "failed" in evidence.values(): status="blocked"
        elif any(evidence.get(k)!="verified" for k in GATES): status="research"
        elif contribution<=0 or monthly<=0 or net<0: status="revise"
        else: status="review"
        return {"monthly_revenue":price*customers,"unit_contribution":contribution,"monthly_surplus":monthly,"horizon_net":net,"operating_break_even_customers":minimum,"horizon_recovery_customers":recovery,"payback_months":payback,"status":status}
