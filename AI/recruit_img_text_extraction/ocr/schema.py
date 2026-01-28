from pydantic import BaseModel
from typing import List, Optional


class JobGroup(BaseModel):
    career_level: Optional[str] = None
    employment_type: Optional[str] = None
    category: Optional[str] = None
    job_title: str
    location: Optional[str] = None
    main_tasks: List[str] = []
    required_skills: List[str] = []
    qualifications: List[str] = []
    preferred: List[str] = []


class JobPosting(BaseModel):
    company_name: Optional[str] = None
    job_groups: List[JobGroup]

