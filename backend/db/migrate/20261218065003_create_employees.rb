class CreateEmployees < ActiveRecord::Migration[8.0]
  def change
    # Trigram index makes "contains" name search (ILIKE '%term%') index-backed.
    enable_extension "pg_trgm"

    create_table :employees do |t|
      t.string  :full_name,       null: false
      t.string  :email,           null: false
      t.string  :job_title,       null: false
      t.string  :department
      t.string  :country,         null: false
      # Salary is annual gross in the country's local currency. Never converted.
      t.decimal :salary,          null: false, precision: 14, scale: 2
      t.string  :currency,        null: false, limit: 3
      t.string  :employment_type, null: false, default: "full_time"
      t.date    :hired_on,        null: false

      t.timestamps
    end

    add_index :employees, :email, unique: true
    # Composite index serves country-only filters too (leftmost prefix), so a
    # separate index on country alone would be redundant.
    add_index :employees, %i[country job_title]
    add_index :employees, :salary
    add_index :employees, :full_name, using: :gin, opclass: :gin_trgm_ops

    add_check_constraint :employees, "salary > 0", name: "employees_salary_positive"
    add_check_constraint :employees, "char_length(currency) = 3", name: "employees_currency_iso_code"
  end
end
