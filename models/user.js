class User {
  constructor(
    university,
    campus,
    idNumber,
    firstName,
    middleName,
    lastName,
    birthdate,
    mobileNumber,
    email,
    password,
    role,
    course,
    yearLevel,
    department,
    status,
    profilePictureUrl,
    resetCode,
    resetCodeExpiration
  ) {
    this.university = university;
    this.campus = campus;
    this.idNumber = idNumber;
    this.firstName = firstName;
    this.middleName = middleName;
    this.lastName = lastName;
    this.birthdate = birthdate;
    this.mobileNumber = mobileNumber;
    this.email = email;
    this.course = course;
    this.role = role;
    this.yearLevel = yearLevel;
    this.department = department;
    this.status = status;
    this.password = password;
    this.profilePictureUrl = profilePictureUrl || null;
    this.resetCode = resetCode || null;
    this.resetCodeExpiration = resetCodeExpiration || null;
  }
}

module.exports = User;
