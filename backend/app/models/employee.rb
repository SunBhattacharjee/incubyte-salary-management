class Employee < ApplicationRecord
  EMAIL_FORMAT = URI::MailTo::EMAIL_REGEXP

  enum :employment_type,
       { full_time: "full_time", part_time: "part_time", contractor: "contractor" },
       validate: true

  normalizes :full_name, :job_title, :department, with: ->(value) { value.squish.presence }
  normalizes :email, with: ->(value) { value.strip.downcase }


  validates :full_name, presence: true, length: { maximum: 120 }
  validates :job_title, presence: true, length: { maximum: 120 }
  validates :department, length: { maximum: 80 }
  validates :email, presence: true, format: { with: EMAIL_FORMAT }, uniqueness: true
  validates :country, presence: true, inclusion: { in: ->(_) { Country.names }, message: "is not a supported country" }
  validates :salary, presence: true, numericality: { greater_than: 0, less_than: 10**12 }
  validates :currency, presence: true
  validate :currency_matches_country
  validates :hired_on, presence: true
  validate :hired_on_not_in_future

  # Currency is derived from the country, never chosen by the client: this is
  # what keeps every salary in a country comparable with the others.
  def country=(value)
    super
    self.currency = Country.currency_for(country)
  end

  private

  def currency_matches_country
    return if country.blank? || currency == Country.currency_for(country)

    errors.add(:currency, "must be the local currency of #{country}")
  end

  def hired_on_not_in_future
    return if hired_on.blank? || hired_on <= Date.current

    errors.add(:hired_on, "can't be in the future")
  end
end
