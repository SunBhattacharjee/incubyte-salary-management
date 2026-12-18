module Api
  module V1
    class EmployeesController < ApplicationController
      before_action :set_employee, only: %i[show update destroy]

      def index
        result = EmployeesQuery.new(params).call

        render json: {
          data: result.records.map { EmployeeSerializer.call(it) },
          meta: {
            page: result.page,
            per_page: result.per_page,
            total_count: result.total_count,
            total_pages: result.total_pages
          }
        }
      end

      def show
        render json: { data: EmployeeSerializer.call(@employee) }
      end

      def create
        employee = Employee.new(employee_params)

        if employee.save
          render json: { data: EmployeeSerializer.call(employee) }, status: :created
        else
          render_validation_errors(employee)
        end
      end

      def update
        if @employee.update(employee_params)
          render json: { data: EmployeeSerializer.call(@employee) }
        else
          render_validation_errors(@employee)
        end
      end

      def destroy
        @employee.destroy!
        head :no_content
      end

      private

      def set_employee
        @employee = Employee.find(params[:id])
      end

      # Currency is deliberately not permitted: it is derived from the country.
      def employee_params
        params.expect(employee: %i[full_name email job_title department country salary employment_type hired_on])
      end
    end
  end
end
