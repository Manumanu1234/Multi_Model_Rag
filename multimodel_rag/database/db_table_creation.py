from sqlalchemy import create_engine, Column, String, Text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

engine = create_engine(
    "postgresql+psycopg2://postgres:manu@localhost:5432/student_db",
    echo=True
)

Base = declarative_base()

class Student(Base):
    __tablename__ = "students"
    PageID = Column(String, primary_key=True)
    Name = Column(String(100))
    Reg = Column(String(50))
    Class = Column(String(50))
    AcademicPerformance = Column(String(10))
    Aadhar = Column(String(20))
    Email = Column(String(120))
    Phone = Column(String(20))
    DOB = Column(String(20))
    Gender = Column(String(10))
    Address = Column(Text)
    Guardian = Column(String(100))
    GuardianContact = Column(String(20))
    BloodGroup = Column(String(5))
    Attendance = Column(String(10))
    Hobbies = Column(Text)
    Clubs = Column(Text)
    Skills = Column(Text)


Base.metadata.create_all(engine)
Session = sessionmaker(bind=engine)

def SessionGetting():
    session = Session()
    return session
