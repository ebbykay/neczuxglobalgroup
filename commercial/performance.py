"""Period-level enterprise metrics; inputs are explicit, not inferred."""
from dataclasses import dataclass
from decimal import Decimal, localcontext, ROUND_HALF_UP
from commercial.planning import money

@dataclass(frozen=True)
class Period:
    leads:int
    qualified:int
    won:int
    revenue:str
    operating_cost:str
    collected:str
    acquisition_cost:str
    new_customers:int
    projects_due:int
    projects_on_time:int
    studies_due:int
    studies_completed:int
    opening_subscribers:int
    lost_subscribers:int
    recurring_revenue:str

def count(n):
    if type(n) is not int or not 0<=n<=1000000000: raise ValueError("Invalid count")
    return n

def ratio(n,d,scale=100):
    return (Decimal(n)/Decimal(d)*scale).quantize(Decimal("0.01"),rounding=ROUND_HALF_UP) if d else None

def report(p):
    if type(p) is not Period: raise ValueError("Period required")
    leads,q,w,new,due,on,sd,sc,subs,lost=map(count,(p.leads,p.qualified,p.won,p.new_customers,p.projects_due,p.projects_on_time,p.studies_due,p.studies_completed,p.opening_subscribers,p.lost_subscribers))
    if not (w<=q<=leads and on<=due and sc<=sd and lost<=subs): raise ValueError("Inconsistent cohort counts")
    with localcontext() as ctx:
        ctx.prec=40
        rev,cost,cash,acq,mrr=map(money,(p.revenue,p.operating_cost,p.collected,p.acquisition_cost,p.recurring_revenue))
        return {"qualification_percent":ratio(q,leads),"win_percent":ratio(w,q),"operating_surplus":rev-cost,"operating_margin_percent":ratio(rev-cost,rev),"cash_collected":cash,"customer_acquisition_cost":ratio(acq,new,1),"on_time_percent":ratio(on,due),"research_completion_percent":ratio(sc,sd),"subscriber_churn_percent":ratio(lost,subs),"monthly_recurring_revenue":mrr}

def compare(actual,target,direction):
    if direction not in ("higher","lower"): raise ValueError("Invalid direction")
    if not isinstance(target,Decimal) or not target.is_finite(): raise ValueError("Finite Decimal target required")
    if actual is None: return {"variance":None,"status":"unavailable"}
    if not isinstance(actual,Decimal) or not actual.is_finite(): raise ValueError("Finite Decimal actual required")
    with localcontext() as ctx:
        ctx.prec=40
        variance=actual-target
        met=variance>=0 if direction=="higher" else variance<=0
        return {"variance":variance,"status":"met" if met else "below_target"}
