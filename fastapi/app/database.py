from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

# MySQL 접속 정보 (Spring과 동일한 DB)
# 형태: mysql+pymysql://계정:비밀번호@IP주소:포트/DB이름
SQLALCHEMY_DATABASE_URL = os.getenv("SQLALCHEMY_DATABASE_URL")
SQLALCHEMY_DATABASE_URL = "mysql+pymysql://root:hjk741aa@localhost:3306/common_local"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    # 크롤러는 연결을 자주 맺고 끊으므로 커넥션 풀 설정이 중요합니다.
    pool_size=10,
    max_overflow=20,
    echo=True
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()