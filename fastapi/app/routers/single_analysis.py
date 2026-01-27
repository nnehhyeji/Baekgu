# from fastapi import APIRouter, BackgroundTasks



# router = APIRouter(
#     prefix="/fastapi/v1/singleanalysis",
#     tags=["Singleanalysis"]
# )

# @router.post("/")
# def analyze_single(    
#     background_tasks: BackgroundTasks
# ):
#     background_tasks.add_task(
#         run_single_analysis,
#         owner,
#         repo,
#         userinput
#     )

#     return {
#         "status": "accepted",
#         "message": "분석이 시작되었습니다"
#     }