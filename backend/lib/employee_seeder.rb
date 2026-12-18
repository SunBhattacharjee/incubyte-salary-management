# Generates a realistic, reproducible employee dataset.
#
# * Names combine random first and last names from db/seeds/*.txt.
# * Salaries come from a per-country base (local currency) scaled by a
#   per-title multiplier and a +/-20% spread, so insights have real signal.
# * A seeded Random makes every run produce the same dataset.
# * Rows are written with insert_all in batches: one INSERT per batch instead
#   of one per employee, which takes 10,000 rows from ~20s to well under 1s.
#
# insert_all skips model validations and callbacks, so the seeder sets the
# derived currency itself; the spec suite checks seeded rows are valid.
class EmployeeSeeder
  NAMES_DIR = Rails.root.join("db/seeds")

  # Annual base salary for a multiplier-1.0 role, in local currency.
  COUNTRY_BASE_SALARY = {
    "United States"  => 110_000,
    "United Kingdom" => 60_000,
    "Germany"        => 65_000,
    "Netherlands"    => 60_000,
    "Canada"         => 95_000,
    "Australia"      => 115_000,
    "Singapore"      => 90_000,
    "India"          => 1_600_000,
    "Japan"          => 7_000_000,
    "Brazil"         => 150_000
  }.freeze

  # Relative headcount per country.
  COUNTRY_WEIGHTS = {
    "United States" => 22, "India" => 20, "United Kingdom" => 12, "Germany" => 9,
    "Canada" => 8, "Brazil" => 8, "Netherlands" => 6, "Australia" => 6,
    "Singapore" => 5, "Japan" => 4
  }.freeze

  # title => [department, salary multiplier, relative headcount]
  JOB_TITLES = {
    "Software Engineer"           => [ "Engineering", 1.00, 18 ],
    "Senior Software Engineer"    => [ "Engineering", 1.35, 10 ],
    "Engineering Manager"         => [ "Engineering", 1.65, 3 ],
    "QA Engineer"                 => [ "Engineering", 0.85, 5 ],
    "DevOps Engineer"             => [ "Engineering", 1.10, 4 ],
    "Data Analyst"                => [ "Data", 0.85, 5 ],
    "Data Scientist"              => [ "Data", 1.20, 4 ],
    "Product Manager"             => [ "Product", 1.30, 4 ],
    "Product Designer"            => [ "Product", 1.00, 4 ],
    "Account Executive"           => [ "Sales", 0.90, 8 ],
    "Sales Manager"               => [ "Sales", 1.25, 3 ],
    "Marketing Specialist"        => [ "Marketing", 0.75, 5 ],
    "HR Generalist"               => [ "People", 0.70, 3 ],
    "Recruiter"                   => [ "People", 0.75, 3 ],
    "Accountant"                  => [ "Finance", 0.80, 3 ],
    "Financial Analyst"           => [ "Finance", 0.90, 3 ],
    "Customer Support Specialist" => [ "Support", 0.50, 10 ],
    "Operations Manager"          => [ "Operations", 1.05, 3 ],
    "Director"                    => [ "Leadership", 2.20, 2 ]
  }.freeze

  EMPLOYMENT_TYPE_WEIGHTS = { "full_time" => 85, "part_time" => 6, "contractor" => 9 }.freeze
  HIRE_DATE_RANGE = (Date.new(2012, 1, 1)..Date.new(2026, 11, 30)).freeze
  SALARY_SPREAD = 0.20

  def initialize(count: 10_000, seed: 42, batch_size: 1_000)
    @count = count
    @random = Random.new(seed)
    @batch_size = batch_size
  end

  # Replaces all employees with a freshly generated set; returns the count.
  def call
    Employee.transaction do
      Employee.delete_all
      build_rows.each_slice(@batch_size) { |batch| Employee.insert_all!(batch) }
    end
    @count
  end

  private

  def build_rows
    first_names = read_names("first_names.txt")
    last_names = read_names("last_names.txt")
    email_counts = Hash.new(0)
    now = Time.current

    Array.new(@count) do
      first = first_names.sample(random: @random)
      last = last_names.sample(random: @random)
      country = weighted_pick(COUNTRY_WEIGHTS)
      title = weighted_pick(JOB_TITLES.transform_values(&:last))
      department, multiplier, = JOB_TITLES.fetch(title)

      {
        full_name: "#{first} #{last}",
        email: unique_email(first, last, email_counts),
        job_title: title,
        department: department,
        country: country,
        currency: Country.currency_for(country),
        salary: salary_for(country, multiplier),
        employment_type: weighted_pick(EMPLOYMENT_TYPE_WEIGHTS),
        hired_on: random_hire_date,
        created_at: now,
        updated_at: now
      }
    end
  end

  def read_names(file)
    NAMES_DIR.join(file).readlines(chomp: true).map(&:strip).reject(&:empty?)
  end

  def unique_email(first, last, counts)
    local = [ first, last ].join(".").downcase.gsub(/[^a-z0-9.]/, "")
    counts[local] += 1
    suffix = counts[local] == 1 ? "" : counts[local].to_s
    "#{local}#{suffix}@example.com"
  end

  def salary_for(country, multiplier)
    country_base = COUNTRY_BASE_SALARY.fetch(country)
    spread = 1 + ((@random.rand * 2) - 1) * SALARY_SPREAD
    # Round to a granularity that looks like a real offer in that currency.
    step = country_base >= 1_000_000 ? 10_000 : 500
    ((country_base * multiplier * spread) / step).round * step
  end

  def random_hire_date
    span = (HIRE_DATE_RANGE.last - HIRE_DATE_RANGE.first).to_i
    HIRE_DATE_RANGE.first + @random.rand(span + 1)
  end

  def weighted_pick(weights)
    target = @random.rand * weights.values.sum
    weights.each do |value, weight|
      return value if (target -= weight) < 0
    end
    weights.keys.last
  end
end
