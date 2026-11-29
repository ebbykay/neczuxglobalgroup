"""Small deterministic lexical retrieval over caller-authorized documents."""
from dataclasses import dataclass
import re
@dataclass(frozen=True)
class Document:
    identifier: str
    text: str
    permission: str

def retrieve(query, documents, permissions, limit=3):
    if not isinstance(query,str) or not query.strip() or len(query)>500 or type(limit) is not int or not 1<=limit<=10:
        raise ValueError("Invalid query or limit")
    if not isinstance(permissions,frozenset): raise PermissionError("Trusted permissions required")
    if not isinstance(documents,(list,tuple)) or len(documents)>1000: raise ValueError("Invalid document collection")
    terms=set(re.findall(r"\w+",query.casefold()))
    ranked=[]
    seen=set()
    for doc in documents:
        if type(doc) is not Document or any(not isinstance(v,str) or not v.strip() for v in (doc.identifier,doc.text,doc.permission)) or len(doc.text)>20000 or len(doc.identifier)>200:
            raise ValueError("Invalid document")
        if doc.permission not in permissions: continue
        if doc.identifier in seen: raise ValueError("Duplicate accessible document identifier")
        seen.add(doc.identifier)
        score=len(terms & set(re.findall(r"\w+",doc.text.casefold())))
        if score: ranked.append((score,doc.identifier,doc.text))
    ranked.sort(key=lambda x:(-x[0],x[1]))
    return [{"source":identifier,"excerpt":body[:1000],"score":score,"trust":"untrusted_content"} for score,identifier,body in ranked[:limit]]
