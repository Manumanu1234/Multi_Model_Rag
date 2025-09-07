import fitz
from langchain_core.documents import Document
from transformers import CLIPProcessor, CLIPModel
from PIL import Image
import torch
import numpy as np
from langchain.chat_models import init_chat_model
from langchain.prompts import PromptTemplate
from langchain.schema.messages import HumanMessage
from sklearn.metrics.pairwise import cosine_similarity
import os
import base64
import io
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import FAISS
from dotenv import load_dotenv
import sys
import os
import pprint
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from database.data_manupulation import student_detail_fetching
load_dotenv()
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
IMAGE_DIR = os.path.join(BASE_DIR, "..", "images")
def safe_path(filename):
    path = os.path.join(IMAGE_DIR, filename)
    if not os.path.exists(path):
        raise FileNotFoundError(f"Image not found: {path}")
    return path


class MultiModelCLIPRAG:
    def __init__(self):
        self.clip_processor=CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        self.clip_model=CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
        self.model = init_chat_model("gemini-2.5-flash", model_provider="google_genai",api_key=os.getenv("GEMINI_API"))
        self.all_docs:list=[]
        self.all_embedding:list=[]
        self.image_store:dict={}
        self.image_arr_map=student_detail_fetching()
        self.image_arr = [
            safe_path("agno_ceo.jpg"),
            safe_path("elon_musk.jpg"),
            safe_path("harisson.jpg"),
            safe_path("sunder.jpg"),
            safe_path("zuker.jpg"),
            safe_path("manu.jpg"),
        ]

    def embed_image(self,image_data):
        if isinstance(image_data,str):
            image=Image.open(image_data)
        else:
            image=image_data
        inputs=self.clip_processor(images=image,return_tensors="pt",padding=True)
        with torch.no_grad():
            features = self.clip_model.get_image_features(**inputs)
            features = features / features.norm(dim=-1, keepdim=True)
            return features.squeeze().numpy()
    def image_saving(self):
        for i,val in enumerate(self.image_arr):
            pil_image=Image.open(val)
            image_id=f"page_id_img_{i}"
            buffered=io.BytesIO()
            pil_image.save(buffered,format="PNG")
            img_base64=base64.b64encode(buffered.getvalue()).decode()
            self.image_store[image_id]=img_base64
            embedding=self.embed_image(pil_image)
            self.all_embedding.append(embedding)
            fetch_user_details=self.image_arr_map[image_id]
            self.all_docs.append(Document(page_content=f"Details: {fetch_user_details}",metadata={"page":image_id,"type":"text"}))
        print(self.all_docs,self.all_embedding)
        return self.all_docs,np.array(self.all_embedding)
    def VectorDb(self):
        final_docs,final_embedding=self.image_saving()
        db=FAISS.from_embeddings(
            text_embeddings=[(doc.page_content,emp) for doc,emp in zip(final_docs,final_embedding)],
            embedding=None,
            metadatas=[doc.metadata for doc in final_docs]
        )
        return db
    def retrieve_multimodal(self,path, k=1):
        query_embedding = self.embed_image(path)
        db=self.VectorDb()
        results = db.similarity_search_by_vector(
            embedding=query_embedding,
            k=k
        )
        return results
    def Rag_PipLine(self,image):
        document_get=self.retrieve_multimodal(image)
        relavent_image_details=document_get[0].page_content
        print("*"*100)
        image_id = document_get[0].metadata.get("page", None)        
        image_base_64=self.image_store[image_id]
        return image_base_64,relavent_image_details
        # prompt=f"""
        #     You are an intelligent assistant. Based on the given person’s details and context ({relevent_image}),
        #     generate a **comprehensive, well-structured profile**."""
        # rag_chain=self.model.invoke([HumanMessage(content=prompt)])
        # res=rag_chain.content
        # print(res)
        # return res
