from sqlalchemy import Column, BigInteger, String, Text, DateTime, ForeignKey, JSON, Integer, func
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
    jasoseol_id = Column(BigInteger, nullable=False) # @NotNull 대응
    company_name = Column(String(255), nullable=False)
    company_image = Column(String(255), nullable=False)
    recruit_title = Column(String(255), nullable=False)
    job_role = Column(String(255), nullable=False)
    
    # Enum 타입들은 Java의 @Enumerated(EnumType.STRING)에 맞춰 String으로 유지
    company_type = Column(String(50), nullable=False) 
    career_type = Column(String(50), nullable=False)
    employment_type = Column(String(50), nullable=False)

    detail_url = Column(String(255), nullable=False)
    career_site_url = Column(Text, nullable=False)
    recruit_image = Column(Text, nullable=False)
    
    employment_start_date = Column(DateTime, nullable=False)
    employment_end_date = Column(DateTime, nullable=False)    
    
    company_analysis = Column(Text, nullable=True)
    recent_trend = Column(Text, nullable=True) 
    view_count = Column(BigInteger, default=0, nullable=False)

    # 관계 설정 (1:N)
    questions = relationship("PostingQuestion", back_populates="job_posting", cascade="all, delete-orphan")    

# ==============================
# JobPostingOCR 모델 (신규 추가)
# ==============================
class JobPostingOCR(Base):
    __tablename__ = "job_postings_ocr"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    # JPA 엔티티에 연관관계 대신 ID만 있으므로 그대로 유지
    job_posting_id = Column(BigInteger, nullable=False)     
    company_name = Column(String(255))
    job_info = Column(JSON) 
    job_role = Column(String(255))


# ==============================
# PostingQuestion 모델
# ==============================
class PostingQuestion(Base):
    __tablename__ = "posting_questions"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    # Foreign Key 설정
    posting_id = Column(BigInteger, ForeignKey("job_postings.id"), nullable=False)
    question_text = Column(Text, nullable=False)
    max_chars = Column(BigInteger)

    # 관계 설정 (N:1)
    job_posting = relationship("JobPosting", back_populates="questions")

class SingleAnalysis(Base):
    __tablename__ = "single_analysis"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    user_id = Column(BigInteger, nullable=False)
    project_subject = Column(String(255), nullable=False)
    frameworks = Column(JSON, nullable=False)
    improvement_suggestions = Column(JSON, nullable=False)
    collaboration_style = Column(JSON, nullable=False)
    owner = Column(String(255), nullable=False)
    repo = Column(String(255), nullable=False)
    language = Column(String(255), nullable=True)

    # 1:N 관계 설정 (핵심기능 테이블과의 연결)
    features = relationship("CoreFeature", back_populates="analysis", cascade="all, delete-orphan")


class CoreFeature(Base):
    __tablename__ = "core_features"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    analysis_id = Column(BigInteger, ForeignKey("single_analysis.id"), nullable=False)
    feature_name = Column(String(255), nullable=True)
    feature_description = Column(Text, nullable=True)
    implementation_method = Column(Text, nullable=True)
    job_value = Column(Text, nullable=True)

    # 역참조 설정
    analysis = relationship("SingleAnalysis", back_populates="features")

class CustomUserReport(Base):
    __tablename__ = "custom_user_reports"

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    user_id = Column(BigInteger, nullable=False)
    progress = Column(Integer, nullable=False, default=0) 
    build_status = Column(String(50), nullable=True)


    target_roles = Column(String(255), nullable=True)
    core_skills = Column(JSON, nullable=True)
    project_experience_summary = Column(JSON, nullable=True)
    strength_keywords = Column(JSON, nullable=True)
    collaboration_skills = Column(JSON, nullable=True)
    user_identity = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=func.now(), server_default=func.now())
    
    # 단일 분석 ID 참조 필드
    analysis_id_1 = Column(BigInteger, nullable=True)
    analysis_id_2 = Column(BigInteger, nullable=True)
    analysis_id_3 = Column(BigInteger, nullable=True)

class RecommendationReason(Base):
    __tablename__ = "recommendation_reasons"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(BigInteger, nullable=False)   
    posting_id = Column(BigInteger, nullable=False)
    recommendation_reason = Column(Text, nullable=True) 
    score = Column(BigInteger, nullable=False)
    custom_user_report_id = Column(BigInteger, nullable=False)

class CoverLetterQuestion(Base):
    __tablename__ = "cover_letter_questions" 

    id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
    cover_letter_id = Column(BigInteger, nullable=False)  
    question_text = Column(String, nullable=False)  
    max_chars = Column(BigInteger, nullable=True)   
    question_number = Column(BigInteger, nullable=False) 

# class CompanyAnalysis(Base):
#     __tablename__ = "company_analysis"

#     id = Column(BigInteger, primary_key=True, index=True, autoincrement=True)
#     job_posting_id = Column(BigInteger, ForeignKey("job_postings.id", ondelete="CASCADE"), nullable=False)
#     company_summary = Column(Text, nullable=False)
#     recent_trend = Column(Text, nullable=False)

#     # 공고 테이블과의 관계 설정 (필요시)
#     job_posting = relationship("JobPosting", back_populates="analysis")