from sqlalchemy import Column, BigInteger, String, Text, DateTime, ForeignKey, Enum as SqlEnum
from sqlalchemy.orm import relationship
import enum
from .database import Base

# Spring의 Enum 타입 정의
class EmploymentType(enum.Enum):
    DATE = "DATE"
    UNTIL_FILLED = "UNTIL_FILLED"

class JobPosting(Base):
    __tablename__ = "job_postings"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    company_name = Column(String(255), nullable=False)
    company_image = Column(Text, nullable=False)
    recruit_title = Column(String(255), nullable=False)
    job_title = Column(String(255), nullable=False)
    
    # Enum 설정 (Spring의 @Enumerated(EnumType.STRING) 대응)
    company_type = Column(String(50), nullable=False) 
    career_type = Column(String(50), nullable=False)
    employment_type = Column(String(50), nullable=False)

    detail_url = Column(Text, nullable=False)
    career_site_url = Column(Text, nullable=False)
    recruit_image = Column(Text, nullable=False)
    
    employment_start_date = Column(DateTime, nullable=False)
    employment_end_date = Column(DateTime, nullable=False)
    
    company_analysis = Column(Text, nullable=False)
    view_count = Column(BigInteger, default=0, nullable=False)

    jasoseol_id = Column(BigInteger, nullable=True)

    # 자소서 문항과의 관계 (1:N)
    questions = relationship("PostingQuestion", back_populates="job_posting")


class PostingQuestion(Base):
    __tablename__ = "posting_questions"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    
    # Spring의 @JoinColumn(name = "posting_id") 대응
    posting_id = Column(BigInteger, ForeignKey("job_postings.id"), nullable=False)
    
    question_text = Column(Text, nullable=False) # Java의 String은 DB에서 보통 Text나 Varchar
    max_chars = Column(BigInteger)

    # JobPosting과의 관계 (N:1)
    job_posting = relationship("JobPosting", back_populates="questions")