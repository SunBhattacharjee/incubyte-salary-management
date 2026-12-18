require "rails_helper"

RSpec.describe Employee do
  subject(:employee) { build(:employee) }

  it "is valid with the factory defaults" do
    expect(employee).to be_valid
  end

  describe "validations" do
    it { is_expected.to validate_presence_of(:full_name) }
    it { is_expected.to validate_presence_of(:job_title) }
    it { is_expected.to validate_presence_of(:email) }
    it { is_expected.to validate_presence_of(:hired_on) }
    it { is_expected.to validate_length_of(:full_name).is_at_most(120) }
    it { is_expected.to validate_uniqueness_of(:email).case_insensitive }
    it { is_expected.to validate_numericality_of(:salary).is_greater_than(0) }

    it "rejects a malformed email" do
      employee.email = "not-an-email"
      expect(employee).not_to be_valid
      expect(employee.errors[:email]).to include("is invalid")
    end

    it "rejects a country the organisation does not operate in" do
      employee.country = "Atlantis"
      expect(employee).not_to be_valid
      expect(employee.errors[:country]).to include("is not a supported country")
    end

    it "rejects an unknown employment type" do
      employee.employment_type = "intern"
      expect(employee).not_to be_valid
      expect(employee.errors[:employment_type]).to be_present
    end

    it "rejects a hire date in the future" do
      employee.hired_on = Date.current + 1
      expect(employee).not_to be_valid
      expect(employee.errors[:hired_on]).to include("can't be in the future")
    end
  end

  describe "currency" do
    it "is derived from the country" do
      employee.country = "Japan"
      expect(employee.currency).to eq("JPY")
    end

    it "follows the country when it changes" do
      employee = create(:employee, country: "India")
      employee.update!(country: "Germany")
      expect(employee.reload.currency).to eq("EUR")
    end

    it "rejects a currency that is not the country's local currency" do
      employee.country = "United Kingdom"
      employee.currency = "USD"
      expect(employee).not_to be_valid
      expect(employee.errors[:currency]).to include("must be the local currency of United Kingdom")
    end
  end

  describe "normalisation" do
    it "downcases and strips the email" do
      employee = create(:employee, email: "  Jane.Doe@Example.COM ")
      expect(employee.email).to eq("jane.doe@example.com")
    end

    it "collapses whitespace in names and titles" do
      employee = build(:employee, full_name: "  Jane   Doe ", job_title: " Data  Analyst")
      expect(employee.full_name).to eq("Jane Doe")
      expect(employee.job_title).to eq("Data Analyst")
    end
  end

  describe "database constraints" do
    it "enforces unique emails even when validations are skipped" do
      create(:employee, email: "dup@example.com")
      duplicate = build(:employee, email: "dup@example.com")
      expect { duplicate.save(validate: false) }.to raise_error(ActiveRecord::RecordNotUnique)
    end

    it "enforces a positive salary even when validations are skipped" do
      employee = build(:employee, salary: -1)
      expect { employee.save(validate: false) }.to raise_error(ActiveRecord::StatementInvalid, /employees_salary_positive/)
    end
  end
end
