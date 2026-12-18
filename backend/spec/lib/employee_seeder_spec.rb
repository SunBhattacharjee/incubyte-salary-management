require "rails_helper"

RSpec.describe EmployeeSeeder do
  it "seeds 10,000 employees by default" do
    expect(described_class.new.call).to eq(10_000)
    expect(Employee.count).to eq(10_000)
  end

  it "gives every employee a unique email" do
    described_class.new(count: 2_000).call

    expect(Employee.distinct.count(:email)).to eq(2_000)
  end

  it "builds names from the first and last name files" do
    first_names = Rails.root.join("db/seeds/first_names.txt").readlines(chomp: true)
    last_names = Rails.root.join("db/seeds/last_names.txt").readlines(chomp: true)

    described_class.new(count: 200).call

    Employee.pluck(:full_name).each do |name|
      first, last = name.split(" ", 2)
      expect(first_names).to include(first)
      expect(last_names).to include(last)
    end
  end

  it "produces rows that pass model validations" do
    described_class.new(count: 500).call

    invalid = Employee.all.reject(&:valid?)
    expect(invalid.map { |e| e.errors.full_messages }).to eq([])
  end

  it "stores each salary in its country's currency" do
    described_class.new(count: 500).call

    Employee.distinct.pluck(:country, :currency).each do |country, currency|
      expect(currency).to eq(Country.currency_for(country))
    end
  end

  it "covers every supported country" do
    described_class.new(count: 2_000).call

    expect(Employee.distinct.pluck(:country)).to match_array(Country.names)
  end

  it "is reproducible for the same seed" do
    snapshot = -> { Employee.order(:email).pluck(:full_name, :email, :country, :job_title, :salary, :hired_on) }

    described_class.new(count: 300, seed: 7).call
    first_run = snapshot.call
    described_class.new(count: 300, seed: 7).call

    expect(snapshot.call).to eq(first_run)
  end

  it "replaces existing employees instead of appending" do
    create(:employee)

    described_class.new(count: 50).call

    expect(Employee.count).to eq(50)
  end

  it "keeps a pay gap between junior and senior titles" do
    described_class.new(count: 3_000).call

    engineers = Employee.where(country: "United States")
    expect(engineers.where(job_title: "Senior Software Engineer").average(:salary))
      .to be > engineers.where(job_title: "Software Engineer").average(:salary)
  end
end
