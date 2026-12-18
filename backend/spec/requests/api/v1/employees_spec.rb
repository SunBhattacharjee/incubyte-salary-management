require "rails_helper"

RSpec.describe "Employees API" do
  let(:valid_attributes) do
    {
      full_name: "Priya Sharma",
      email: "priya.sharma@example.com",
      job_title: "Data Analyst",
      department: "Analytics",
      country: "India",
      salary: 1_800_000,
      employment_type: "full_time",
      hired_on: "2023-06-01"
    }
  end

  describe "GET /api/v1/employees" do
    it "returns employees with pagination metadata" do
      create_list(:employee, 3)

      get "/api/v1/employees"

      expect(response).to have_http_status(:ok)
      expect(json["data"].size).to eq(3)
      expect(json["meta"]).to eq("page" => 1, "per_page" => 25, "total_count" => 3, "total_pages" => 1)
    end

    it "serialises every field the UI needs" do
      create(:employee, full_name: "Ana Souza", country: "Brazil", salary: 120_000.5)

      get "/api/v1/employees"

      expect(json["data"].first).to include(
        "full_name" => "Ana Souza",
        "country" => "Brazil",
        "currency" => "BRL",
        "salary" => 120_000.5,
        "employment_type" => "full_time",
        "hired_on" => "2022-04-01"
      )
    end

    describe "pagination" do
      before { create_list(:employee, 5) }

      it "returns the requested page" do
        get "/api/v1/employees", params: { page: 2, per_page: 2, sort: "created_at" }

        expect(json["data"].size).to eq(2)
        expect(json["meta"]).to include("page" => 2, "per_page" => 2, "total_count" => 5, "total_pages" => 3)
      end

      it "returns an empty page past the end" do
        get "/api/v1/employees", params: { page: 10, per_page: 2 }

        expect(json["data"]).to eq([])
        expect(json["meta"]["total_count"]).to eq(5)
      end

      it "caps per_page so a client cannot pull the whole table" do
        get "/api/v1/employees", params: { per_page: 10_000 }

        expect(json["meta"]["per_page"]).to eq(EmployeesQuery::MAX_PER_PAGE)
      end

      it "falls back to sane defaults for junk values" do
        get "/api/v1/employees", params: { page: "-3", per_page: "abc" }

        expect(json["meta"]).to include("page" => 1, "per_page" => EmployeesQuery::DEFAULT_PER_PAGE)
      end
    end

    describe "search and filters" do
      before do
        create(:employee, full_name: "Maria Garcia", country: "Brazil", job_title: "Designer", department: "Product")
        create(:employee, full_name: "Mario Rossi", country: "Germany", job_title: "Engineer", department: "Engineering")
        create(:employee, full_name: "John Smith", country: "Germany", job_title: "Designer", employment_type: "contractor")
      end

      it "searches by part of the name, case-insensitively" do
        get "/api/v1/employees", params: { q: "MARI" }

        expect(json["data"].pluck("full_name")).to contain_exactly("Maria Garcia", "Mario Rossi")
      end

      it "treats LIKE wildcards in the search term literally" do
        get "/api/v1/employees", params: { q: "%" }

        expect(json["data"]).to be_empty
      end

      it "filters by country" do
        get "/api/v1/employees", params: { country: "Germany" }

        expect(json["data"].pluck("full_name")).to contain_exactly("Mario Rossi", "John Smith")
      end

      it "combines filters and search" do
        get "/api/v1/employees", params: { country: "Germany", job_title: "Designer" }
        expect(json["data"].pluck("full_name")).to eq([ "John Smith" ])

        get "/api/v1/employees", params: { q: "mari", department: "Product" }
        expect(json["data"].pluck("full_name")).to eq([ "Maria Garcia" ])
      end

      it "filters by employment type" do
        get "/api/v1/employees", params: { employment_type: "contractor" }

        expect(json["data"].pluck("full_name")).to eq([ "John Smith" ])
      end

      it "reports the filtered total, not the table total" do
        get "/api/v1/employees", params: { country: "Germany", per_page: 1 }

        expect(json["meta"]).to include("total_count" => 2, "total_pages" => 2)
      end
    end

    describe "sorting" do
      before do
        create(:employee, full_name: "Bea", salary: 300)
        create(:employee, full_name: "Ada", salary: 100)
        create(:employee, full_name: "Cy", salary: 200)
      end

      it "sorts by name ascending by default" do
        get "/api/v1/employees"

        expect(json["data"].pluck("full_name")).to eq(%w[Ada Bea Cy])
      end

      it "sorts by a whitelisted column and direction" do
        get "/api/v1/employees", params: { sort: "salary", direction: "desc" }

        expect(json["data"].pluck("full_name")).to eq(%w[Bea Cy Ada])
      end

      it "ignores columns that are not sortable" do
        get "/api/v1/employees", params: { sort: "email; DROP TABLE employees" }

        expect(response).to have_http_status(:ok)
        expect(json["data"].pluck("full_name")).to eq(%w[Ada Bea Cy])
      end
    end
  end

  describe "GET /api/v1/employees/:id" do
    it "returns the employee" do
      employee = create(:employee, full_name: "Grace Hopper")

      get "/api/v1/employees/#{employee.id}"

      expect(response).to have_http_status(:ok)
      expect(json["data"]).to include("id" => employee.id, "full_name" => "Grace Hopper")
    end

    it "returns 404 for an unknown id" do
      get "/api/v1/employees/0"

      expect(response).to have_http_status(:not_found)
      expect(json).to eq("error" => "Not found")
    end
  end

  describe "POST /api/v1/employees" do
    it "creates an employee and derives the currency from the country" do
      expect {
        post "/api/v1/employees", params: { employee: valid_attributes }, as: :json
      }.to change(Employee, :count).by(1)

      expect(response).to have_http_status(:created)
      expect(json["data"]).to include("full_name" => "Priya Sharma", "currency" => "INR", "salary" => 1_800_000.0)
    end

    it "does not let the client choose the currency" do
      post "/api/v1/employees", params: { employee: valid_attributes.merge(currency: "USD") }, as: :json

      expect(json["data"]["currency"]).to eq("INR")
    end

    it "returns field errors for invalid input" do
      post "/api/v1/employees",
           params: { employee: valid_attributes.merge(full_name: "", salary: -5, country: "Atlantis") },
           as: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"]).to include(
        "full_name" => [ "can't be blank" ],
        "salary" => [ "must be greater than 0" ],
        "country" => [ "is not a supported country" ]
      )
    end

    it "reports a single, clear message for each blank required field" do
      post "/api/v1/employees", params: { employee: { full_name: "" } }, as: :json

      expect(json["errors"]).to eq(
        "full_name" => [ "can't be blank" ],
        "email" => [ "can't be blank" ],
        "job_title" => [ "can't be blank" ],
        "country" => [ "can't be blank" ],
        "salary" => [ "can't be blank" ],
        "hired_on" => [ "can't be blank" ]
      )
    end

    it "rejects a duplicate email" do
      create(:employee, email: "priya.sharma@example.com")

      post "/api/v1/employees", params: { employee: valid_attributes }, as: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"]["email"]).to include("has already been taken")
    end

    it "returns 400 when the employee payload is missing" do
      post "/api/v1/employees", params: { name: "x" }, as: :json

      expect(response).to have_http_status(:bad_request)
    end
  end

  describe "PATCH /api/v1/employees/:id" do
    let(:employee) { create(:employee, country: "India", salary: 1_000_000) }

    it "updates the employee" do
      patch "/api/v1/employees/#{employee.id}", params: { employee: { salary: 1_250_000 } }, as: :json

      expect(response).to have_http_status(:ok)
      expect(employee.reload.salary).to eq(1_250_000)
    end

    it "moves the currency with the country" do
      patch "/api/v1/employees/#{employee.id}",
            params: { employee: { country: "United States", salary: 95_000 } },
            as: :json

      expect(json["data"]).to include("country" => "United States", "currency" => "USD", "salary" => 95_000.0)
    end

    it "returns field errors and leaves the record unchanged" do
      patch "/api/v1/employees/#{employee.id}", params: { employee: { salary: 0 } }, as: :json

      expect(response).to have_http_status(:unprocessable_content)
      expect(json["errors"]["salary"]).to be_present
      expect(employee.reload.salary).to eq(1_000_000)
    end

    it "returns 404 for an unknown id" do
      patch "/api/v1/employees/0", params: { employee: { salary: 1 } }, as: :json

      expect(response).to have_http_status(:not_found)
    end
  end

  describe "DELETE /api/v1/employees/:id" do
    it "deletes the employee" do
      employee = create(:employee)

      expect { delete "/api/v1/employees/#{employee.id}" }.to change(Employee, :count).by(-1)
      expect(response).to have_http_status(:no_content)
    end

    it "returns 404 for an unknown id" do
      delete "/api/v1/employees/0"

      expect(response).to have_http_status(:not_found)
    end
  end
end
