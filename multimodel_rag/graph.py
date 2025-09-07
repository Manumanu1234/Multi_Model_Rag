from langgraph.graph import StateGraph
from langgraph.graph import END, START, StateGraph, MessagesState
from langgraph.types import Command, interrupt
from langgraph.checkpoint.memory import MemorySaver
from pydantic import BaseModel, Field
from langchain.chat_models import init_chat_model
from dotenv import load_dotenv
from langchain.schema.messages import HumanMessage
from RagArchitecture.multimodel_person_identification import MultiModelCLIPRAG
import os
import base64
import ast
load_dotenv()

class MyState(MessagesState):
    ai_in_loop: str = "None"
    human_in_loop: str = "None"
    person_details: list = []
    final_ans: str = ""

class PredictionFromLLM(BaseModel):
    answer: str = Field(..., description="Respond with exactly 'Yes' or 'No'")

class MultiModelWorkflow:
    def __init__(self):
        self.memory = MemorySaver()
        self.workflow = StateGraph(MyState)
        self.rag_model=MultiModelCLIPRAG()
        self._build_graph()
        self.llm=init_chat_model("gemini-2.5-flash", model_provider="google_genai",api_key=os.getenv("GEMINI_API"))
        self.structured_llm=self.llm.with_structured_output(PredictionFromLLM)
        self.app = self.workflow.compile(checkpointer=self.memory)

    def rag(self, state):
        file_path=state["messages"][-1].content
        predicted_base64,image_details = self.rag_model.Rag_PipLine(file_path)
        with open(file_path, "rb") as img_file:
            user_input_base64 = base64.b64encode(img_file.read()).decode("utf-8")
        img=[user_input_base64,predicted_base64]
        return {"messages": img,"person_details":image_details}

    def second_verification(self,state):
        print("Call Coming")
        image1=state["messages"][-2].content
        image2=state["messages"][-1].content
        content = [
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:image/png;base64,{image1}"
                }
            },
            {
                "type": "image_url",
                "image_url": {
                    "url": f"data:image/png;base64,{image2}"
                }
            },
            {
                "type": "text",
                "text": "Compare these two images and respond strictly with 'Yes' if they represent the same person, otherwise 'No'."
            }
        ]

        messages = HumanMessage(content=content)

        print(">>> Invoking Structured LLM...")
        response =self.structured_llm.invoke([messages])
        print(">>> Got Structured Response:", response)

        return {"ai_in_loop": response.answer}

    def fetch_data(self, state):
        image_id=state["person_details"]
        print(type(image_id))
        details_str = image_id.replace("Details: ", "", 1)
        details_dict = ast.literal_eval(details_str)
        print("*"*100)
        print(type(details_dict))
        print(details_dict)
        print("*"*100)
        name = details_dict.get("Name")
        registration_no = details_dict.get("Registration No")
        return {"messages": f" Name : {name}   RegNo : {registration_no} "}

    def human_verification(self, state):
        print("--------------------User interruption-------------------")
        person_details_small = state["messages"][-1].content
        feedback = interrupt(f"Are You Looking to The Person :{person_details_small}")
        print(f"Are You Looking to The Person :{person_details_small}")
        return {"human_in_loop": feedback}

    def llm_summary(self, state):
        print("----Final LLM-----")
        relevent_image=state["person_details"]
        prompt=f"""
            You are an intelligent assistant. Based on the given person’s details and context ({relevent_image}),
            generate a **comprehensive, well-structured profile**."""
        rag_chain=self.llm.invoke([HumanMessage(content=prompt)])
        res=rag_chain.content
        return {"messages": res, "final_ans": res}

    def message1(self, state):
        return {"messages": "There is No such person Found..."}

    def message2(self, state):
        return {"message": "Sorry For The inconvenience There is No such Person Found..."}


    def router1(self, state):
        return "Yes" if state.get("ai_in_loop") == "Yes" else "No"

    def router2(self, state):
        return "Yes" if state.get("human_in_loop") == "Yes" else "No"


    def _build_graph(self):
        wf = self.workflow

        wf.add_node("RAGV", self.rag)
        wf.add_node("LLMV", self.second_verification)
        wf.add_node("PERSONDETAILS", self.fetch_data)
        wf.add_node("HUMANV", self.human_verification)
        wf.add_node("SUMMURY", self.llm_summary)
        wf.add_node("EMESSAGE1", self.message1)
        wf.add_node("EMESSAGE2", self.message2)

   
        wf.add_edge(START, "RAGV")
        wf.add_edge("RAGV", "LLMV")
        wf.add_conditional_edges("LLMV", self.router1, {"Yes": "PERSONDETAILS", "No": "EMESSAGE1"})
        wf.add_edge("PERSONDETAILS", "HUMANV")
        wf.add_conditional_edges("HUMANV", self.router2, {"Yes": "SUMMURY", "No": "EMESSAGE2"})
        wf.add_edge("HUMANV", "SUMMURY")
        wf.add_edge("SUMMURY", END)
        wf.add_edge("EMESSAGE1", END)
        wf.add_edge("EMESSAGE2", END)

    # ---------------- API Method to invoke workflow ----------------
    def invoke(self, initial_input):
        thread_config = {"configurable": {"thread_id": "id_1"}}
        return self.app.invoke(initial_input, config=thread_config)
    def invoke_human(self,middle_input):
        thread_config = {"configurable": {"thread_id": "id_1"}}
        return self.app.invoke(Command(resume=middle_input), config=thread_config)
