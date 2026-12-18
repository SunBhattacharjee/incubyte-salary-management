require "rails_helper"

RSpec.describe SalaryInsights do
  subject(:insights) { described_class.new }

  # A small dataset whose answers are easy to check by hand.
  #   India (INR): Engineer 100, 300 | Designer 200, 1000
  #   Japan (JPY): Engineer 5000, 7000 | Designer 6000
  before do
    { "Engineer" => [ 100, 300 ], "Designer" => [ 200, 1000 ] }.each do |title, salaries|
      salaries.each { |salary| create(:employee, country: "India", job_title: title, salary:) }
    end
    { "Engineer" => [ 5000, 7000 ], "Designer" => [ 6000 ] }.each do |title, salaries|
      salaries.each { |salary| create(:employee, country: "Japan", job_title: title, salary:) }
    end
  end

  describe "#summary" do
    it "counts employees, countries and titles" do
      expect(insights.summary).to eq(headcount: 7, countries: 2, job_titles: 2)
    end
  end

  describe "#by_country" do
    it "returns min, max, average, median and headcount per country, largest first" do
      expect(insights.by_country).to eq([
        { country: "India", currency: "INR", headcount: 4,
          min_salary: 100.0, max_salary: 1000.0, average_salary: 400.0, median_salary: 250.0 },
        { country: "Japan", currency: "JPY", headcount: 3,
          min_salary: 5000.0, max_salary: 7000.0, average_salary: 6000.0, median_salary: 6000.0 }
      ])
    end

    it "rounds the average to two decimals" do
      Employee.delete_all
      [ 100, 101, 101 ].each { |salary| create(:employee, country: "Germany", salary:) }

      expect(insights.by_country.first[:average_salary]).to eq(100.67)
    end
  end

  describe "#by_job_title_in_country" do
    it "returns stats per title within each country, best paid first" do
      rows = insights.by_job_title_in_country.map do |row|
        row.values_at(:country, :job_title, :headcount, :min_salary, :max_salary, :average_salary, :median_salary)
      end

      expect(rows).to eq([
        [ "India", "Designer", 2, 200.0, 1000.0, 600.0, 600.0 ],
        [ "India", "Engineer", 2, 100.0, 300.0, 200.0, 200.0 ],
        [ "Japan", "Designer", 1, 6000.0, 6000.0, 6000.0, 6000.0 ],
        [ "Japan", "Engineer", 2, 5000.0, 7000.0, 6000.0, 6000.0 ]
      ])
    end

    it "never averages salaries across countries" do
      engineer_rows = insights.by_job_title_in_country.select { |row| row[:job_title] == "Engineer" }

      expect(engineer_rows.map { |row| [ row[:currency], row[:average_salary] ] })
        .to eq([ [ "INR", 200.0 ], [ "JPY", 6000.0 ] ])
    end
  end

  describe "#top_paying_titles" do
    # Country medians: India 250, Japan 6000.
    # Designer: (200/250 + 1000/250 + 6000/6000) / 3 = (0.8 + 4 + 1) / 3 = 1.93
    # Engineer: (100/250 + 300/250 + 5000/6000 + 7000/6000) / 4 = 3.6 / 4 = 0.9
    it "ranks titles by a currency-neutral pay index" do
      expect(insights.top_paying_titles).to eq([
        { job_title: "Designer", headcount: 3, countries: 2, pay_index: 1.93 },
        { job_title: "Engineer", headcount: 4, countries: 2, pay_index: 0.9 }
      ])
    end

    it "honours the limit" do
      expect(insights.top_paying_titles(limit: 1).map { it[:job_title] }).to eq([ "Designer" ])
    end
  end

  context "with no employees" do
    before { Employee.delete_all }

    it "returns empty results instead of failing" do
      expect(insights.call).to eq(
        summary: { headcount: 0, countries: 0, job_titles: 0 },
        countries: [],
        job_titles_by_country: [],
        top_paying_titles: []
      )
    end
  end
end
