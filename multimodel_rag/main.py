from fastapi import FastAPI, File, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import shutil, os
import uvicorn
from graph import MultiModelWorkflow
from pydantic import BaseModel, Field
app = FastAPI(title="MultiModel Workflow API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"]
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

workflow_obj = None

@app.on_event("startup")
def startup_event():
    global workflow_obj
    print("Initializing MultiModelWorkflow...")
    workflow_obj = MultiModelWorkflow()
    print("Workflow initialized successfully!")

@app.post("/start")
async def initial(file: UploadFile = File(...)):
    try:
        file_path = os.path.join(UPLOAD_DIR, file.filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        res = workflow_obj.invoke(initial_input={'messages': file_path})
        human_message = res["__interrupt__"][0].value
        return JSONResponse(content={
            "status": "success",
            "human_message": human_message
        })
    except Exception as e:
        return JSONResponse(content={"status": "error", "message": str(e)})


class HumanInput(BaseModel):
    human_data:str
    
@app.post("/human-loop")
async def verify(user_input: HumanInput):
    try:
        middle_input = user_input.human_data
        res = workflow_obj.invoke_human(middle_input)
        final_answer = res["final_ans"]
        return JSONResponse(content={
            "status": "success",
            "final_answer": final_answer
        })
    except Exception as e:
        return JSONResponse(content={"status": "error", "message": str(e)})
    
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
