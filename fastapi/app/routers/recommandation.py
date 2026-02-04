import os
import shutil
from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, UploadFile, File, Form, HTTPException
from app.services.recommandation.orchestrator import handle_analysis_orchestration

# Router 설정
router = APIRouter(
    prefix="/fastapi/v1/recommandation",
    tags=["Recommandation"]
)

# 임시 파일 저장 디렉토리
UPLOAD_DIR = os.getenv("PORTFOLIO_DIR", "/tmp/temp_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/")
async def start_analysis(
    background_tasks: BackgroundTasks,    
    user_id: int = Form(...),
    report_id: int = Form(...),
    access_token: str = Form(...),
    
    # 2. 리스트 형태 데이터 처리
    owner_list: List[str] = Form(...),
    repo_list: List[str] = Form(...),
    user_input_list: List[str] = Form(...),
    position_list: List[str] = Form(...),
    framework_list: List[str] = Form(...),
    
    # 3. 파일 업로드 처리 (Optional)
    portfolio: Optional[UploadFile] = File(None)
):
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
    print(f"👀 [DEBUG] owner_list 값: {owner_list}")
    print(f"👀 [DEBUG] owner_list 길이: {len(owner_list)}")
    print(f"👀 [DEBUG] owner_list 값: {repo_list}")
    print(f"👀 [DEBUG] owner_list 길이: {len(repo_list)}")
    print(f"👀 [DEBUG] owner_list 값: {position_list}")
    print(f"👀 [DEBUG] owner_list 길이: {len(position_list)}")
    print(f"👀 [DEBUG] owner_list 값: {framework_list}")
    print(f"👀 [DEBUG] owner_list 길이: {len(framework_list)}")
    
    result = await handle_analysis_orchestration(
        user_id=user_id,
        report_id=report_id,
        owner_list=owner_list,
        repo_list=repo_list,
        user_input_list=user_input_list,
        position_list=position_list,
        framework_list=framework_list,
        access_token=access_token,
        background_tasks=background_tasks,
        portfolio_path=portfolio_path
    )
    
    return result