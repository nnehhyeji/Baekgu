import os
import shutil
import json
from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, UploadFile, File, Form, HTTPException
from app.services.recommandation.orchestrator import handle_analysis_orchestration

# Router 설정
router = APIRouter(
    prefix="/fastapi/v1/recommandation",
    tags=["Recommandation"]
)

# 임시 파일 저장 디렉토리
UPLOAD_DIR = os.getenv("PORTFOLIO_DIR", "./temp_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/")
async def start_analysis(
    background_tasks: BackgroundTasks,    
    user_id: int = Form(...),    
    report_id: int = Form(...),    
    access_token: str = Form(...), 
    
    # [수정] 타입은 str로 받고, 기본값을 "[]" 문자열로 설정
    owner_list: str = Form(default="[]"),
    repo_list: str = Form(default="[]"),
    user_input_list: str = Form(default="[]"),
    position_list: str = Form(default="[]"),
    framework_list: str = Form(default="[]"),
    
    portfolio: Optional[UploadFile] = File(None)
):
    
    print(f"DEBUG: owner_list raw string = {owner_list}")

    try:
        # [수정] JSON 문자열을 실제 파이썬 리스트로 변환
        owners = json.loads(owner_list)
        repos = json.loads(repo_list)
        inputs = json.loads(user_input_list)
        positions = json.loads(position_list)
        frameworks = json.loads(framework_list)
    except Exception as e:
        print(f"❌ JSON 파싱 에러: {e}")
        raise HTTPException(status_code=400, detail="Invalid list format (JSON parse error)")
    
    portfolio_path = None

    # 4. 파일이 업로드되었다면 서버에 임시 저장 후 경로 추출
    if portfolio:
        try:
            # 파일명 충돌 방지를 위해 user_id 등을 섞거나 UUID 사용 권장
            safe_filename = f"{user_id}_{report_id}_{portfolio.filename}"
            file_location = os.path.join(UPLOAD_DIR, safe_filename)
            
            with open(file_location, "wb") as buffer:
                shutil.copyfileobj(portfolio.file, buffer)
            
            portfolio_path = file_location
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")

    # 5. 오케스트레이터 호출
    result = await handle_analysis_orchestration(
        user_id=user_id,
        report_id=report_id,
        owner_list=owners, # 파싱된 리스트
        repo_list=repos,
        user_input_list=inputs,
        position_list=positions,
        framework_list=frameworks,
        access_token=access_token,
        background_tasks=background_tasks,
        portfolio_path=portfolio_path
    )
    
    return result