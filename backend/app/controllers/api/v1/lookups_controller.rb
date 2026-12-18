module Api
  module V1
    # Values for the UI's filter dropdowns and form selects.
    class LookupsController < ApplicationController
      def show
        render json: {
          data: {
            countries: Country::CURRENCIES.map { |name, currency| { name:, currency: } },
            job_titles: Employee.distinct.order(:job_title).pluck(:job_title),
            departments: Employee.where.not(department: nil).distinct.order(:department).pluck(:department),
            employment_types: Employee.employment_types.keys
          }
        }
      end
    end
  end
end
