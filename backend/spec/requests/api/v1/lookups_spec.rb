require "rails_helper"

RSpec.describe "Lookups API" do
  it "returns the values the UI needs for filters and forms" do
    create(:employee, job_title: "Engineer", department: "Engineering")
    create(:employee, job_title: "Designer", department: nil)
    create(:employee, job_title: "Engineer", department: "Engineering")

    get "/api/v1/lookups"

    expect(response).to have_http_status(:ok)
    data = json["data"]
    expect(data["countries"]).to include({ "name" => "India", "currency" => "INR" })
    expect(data["countries"].size).to eq(Country::CURRENCIES.size)
    expect(data["job_titles"]).to eq(%w[Designer Engineer])
    expect(data["departments"]).to eq(%w[Engineering])
    expect(data["employment_types"]).to eq(%w[full_time part_time contractor])
  end
end
