FactoryBot.define do
  factory :employee do
    sequence(:full_name) { |n| "Employee #{n}" }
    sequence(:email) { |n| "employee#{n}@example.com" }
    job_title { "Software Engineer" }
    department { "Engineering" }
    country { "India" }
    salary { 1_500_000 }
    employment_type { "full_time" }
    hired_on { Date.new(2022, 4, 1) }
  end
end
