from app.database import SessionLocal, engine
from app import models
from sqlalchemy import select

def verify_mapping():
    db = SessionLocal()
    try:
        print("🔍 DB 연결 및 모델 매핑 검증 시작...")
        
        # 1. 단순히 쿼리 하나를 생성해봅니다 (실행은 안 함)
        # 만약 컬럼명이 틀리면 여기서 SQLAlchemy가 에러를 감지할 수 있습니다.
        stmt = select(models.JobPosting).limit(1)
        
        # 2. 실제 DB에 쿼리를 날려봅니다.
        # 테이블이 없거나 컬럼명이 다르면 여기서 에러가 발생합니다.
        result = db.execute(stmt).first()
        
        print("✅ 성공: 'job_postings' 테이블과 모델이 잘 연결되었습니다.")
        
    except Exception as e:
        print("❌ 에러 발생: 모델 설정이 실제 DB와 다를 수 있습니다.")
        print(f"상세 에러 내용: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    verify_mapping()