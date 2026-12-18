class EmployeeSerializer
  def self.call(employee)
    {
      id: employee.id,
      full_name: employee.full_name,
      email: employee.email,
      job_title: employee.job_title,
      department: employee.department,
      country: employee.country,
      salary: employee.salary.to_f,
      currency: employee.currency,
      employment_type: employee.employment_type,
      hired_on: employee.hired_on&.iso8601,
      created_at: employee.created_at&.iso8601,
      updated_at: employee.updated_at&.iso8601
    }
  end
end
