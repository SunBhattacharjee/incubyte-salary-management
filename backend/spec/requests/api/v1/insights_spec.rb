require "rails_helper"

RSpec.describe "Insights API" do
  it "returns every insight section as JSON" do
    create(:employee, country: "India", job_title: "Engineer", salary: 1_000_000)
    create(:employee, country: "India", job_title: "Engineer", salary: 2_000_000)
    create(:employee, country: "United States", job_title: "Engineer", salary: 120_000)

    get "/api/v1/insights"

    expect(response).to have_http_status(:ok)
    data = json["data"]
    expect(data["summary"]).to eq("headcount" => 3, "countries" => 2, "job_titles" => 1)
    expect(data["countries"].first).to eq(
      "country" => "India", "currency" => "INR", "headcount" => 2,
      "min_salary" => 1_000_000.0, "max_salary" => 2_000_000.0,
      "average_salary" => 1_500_000.0, "median_salary" => 1_500_000.0
    )
    expect(data["job_titles_by_country"].size).to eq(2)
    expect(data["top_paying_titles"].first).to include("job_title" => "Engineer", "headcount" => 3)
  end

  it "stays fast on the full 10,000-employee dataset" do
    EmployeeSeeder.new.call

    started = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    get "/api/v1/insights"
    elapsed = Process.clock_gettime(Process::CLOCK_MONOTONIC) - started

    expect(response).to have_http_status(:ok)
    expect(json["data"]["summary"]["headcount"]).to eq(10_000)
    expect(elapsed).to be < 1.0
  end
end
