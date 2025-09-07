from db_table_creation import Student,SessionGetting
session=SessionGetting()

def insert_into_student(image_arr_map):
    for page_id, details in image_arr_map.items():
        student = Student(
            PageID=page_id,
            Name=details["Name"],
            Reg=details["Reg"],
            Class=details["Class"],
            AcademicPerformance=details["AcademicPerformance"],
            Aadhar=details["Aadhar"],
            Email=details["Email"],
            Phone=details["Phone"],
            DOB=details["DOB"],
            Gender=details["Gender"],
            Address=details["Address"],
            Guardian=details["Guardian"],
            GuardianContact=details["GuardianContact"],
            BloodGroup=details["BloodGroup"],
            Attendance=details["Attendance"],
            Hobbies=details["Hobbies"],
            Clubs=details["Clubs"],
            Skills=details["Skills"]
        )
        session.merge(student)
    session.commit()
    session.close()

def get_student_details():
    all_students = session.query(Student).all()
    session.close()
    return all_students