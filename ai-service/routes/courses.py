from typing import Any, Optional

from fastapi import APIRouter
from pydantic import BaseModel

from pipeline.course_link_resolver import attach_course_links

router = APIRouter(prefix="/api/courses", tags=["Course Links"])


class ResolveLinksRequest(BaseModel):
    payload: Any
    budget_seconds: Optional[float] = None


@router.post("/resolve-links")
def resolve_links(request: ResolveLinksRequest):
    """Attach exact course/learning-resource URLs to any course-like entries.

    Used both by the resume pipeline and by the Spring Boot backend to heal
    analyses that were stored before real course links were resolved.
    """
    budget = request.budget_seconds if request.budget_seconds and request.budget_seconds > 0 else 60.0
    payload, stats = attach_course_links(request.payload, budget_seconds=budget)
    return {"payload": payload, "stats": stats}
