import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '.')))
from db_query import insert_into_student,get_student_details

# insert_into_student(image_arr_map)

def student_detail_fetching():
    my_dict={}
    all_students=get_student_details()
    for student in all_students:
        primary_key = student.PageID
        my_dict[primary_key] = {
            "Name": student.Name,
            "Registration No": student.Reg,
            "Class": student.Class,
            "AcademicPerformance": student.AcademicPerformance,
            "Aadhar": student.Aadhar,
            "Email": student.Email,
            "Phone": student.Phone,
            "DOB": student.DOB,
            "Gender": student.Gender,
            "Address": student.Address,
            "Guardian": student.Guardian,
            "GuardianContact": student.GuardianContact,
            "BloodGroup": student.BloodGroup,
            "Attendance": student.Attendance,
            "Hobbies": student.Hobbies.split(",") if student.Hobbies else [],
            "Clubs": student.Clubs.split(",") if student.Clubs else [],
            "Skills": student.Skills.split(",") if student.Skills else []
        }
    return my_dict

