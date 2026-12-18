module Api
  module V1
    class InsightsController < ApplicationController
      def show
        render json: { data: SalaryInsights.new.call }
      end
    end
  end
end
