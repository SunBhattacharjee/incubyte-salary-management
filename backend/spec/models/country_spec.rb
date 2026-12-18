require "rails_helper"

RSpec.describe Country do
  it "maps each supported country to an ISO 4217 currency code" do
    expect(Country::CURRENCIES.values).to all(match(/\A[A-Z]{3}\z/))
  end

  it "looks up a country's currency" do
    expect(Country.currency_for("India")).to eq("INR")
    expect(Country.currency_for("Atlantis")).to be_nil
  end

  it "knows which countries are supported" do
    expect(Country.supported?("Germany")).to be(true)
    expect(Country.supported?("Atlantis")).to be(false)
  end
end
