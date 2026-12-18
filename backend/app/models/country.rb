# Countries the organisation employs people in, with each country's payroll
# currency. Salaries are stored in the local currency, so one country maps to
# exactly one currency and per-country aggregates never mix currencies.
#
# Kept as a plain Ruby lookup rather than a table: the list changes rarely and
# a change (new country = new payroll setup) is a deliberate code change.
class Country
  CURRENCIES = {
    "Australia"      => "AUD",
    "Brazil"         => "BRL",
    "Canada"         => "CAD",
    "Germany"        => "EUR",
    "India"          => "INR",
    "Japan"          => "JPY",
    "Netherlands"    => "EUR",
    "Singapore"      => "SGD",
    "United Kingdom" => "GBP",
    "United States"  => "USD"
  }.freeze

  def self.names
    CURRENCIES.keys
  end

  def self.currency_for(name)
    CURRENCIES[name]
  end

  def self.supported?(name)
    CURRENCIES.key?(name)
  end
end
