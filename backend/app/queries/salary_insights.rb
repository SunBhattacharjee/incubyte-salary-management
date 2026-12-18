# Salary insights computed in PostgreSQL with GROUP BY aggregates: the
# database scans the table once per section and Ruby only shapes the rows.
#
# Salaries are in local currency, so every figure is per country. The one
# cross-country view (top-paying titles) uses a currency-free "pay index":
# each salary divided by its country's median, averaged per title. A pay
# index of 1.5 means "earns 1.5x the typical salary in their country".
class SalaryInsights
  TOP_TITLES_LIMIT = 10
  MEDIAN = "PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY salary)".freeze

  def initialize(scope: Employee.all)
    @scope = scope
  end

  def call
    {
      summary: summary,
      countries: by_country,
      job_titles_by_country: by_job_title_in_country,
      top_paying_titles: top_paying_titles
    }
  end

  def summary
    headcount, countries, job_titles = @scope.pick(
      Arel.sql("COUNT(*)"), Arel.sql("COUNT(DISTINCT country)"), Arel.sql("COUNT(DISTINCT job_title)")
    )
    { headcount:, countries:, job_titles: }
  end

  def by_country
    @scope.group(:country, :currency)
          .order(Arel.sql("COUNT(*) DESC"), :country)
          .pluck(:country, :currency, *salary_stats)
          .map { |country, currency, *stats| { country:, currency:, **stats_hash(stats) } }
  end

  def by_job_title_in_country
    @scope.group(:country, :currency, :job_title)
          .order(:country, Arel.sql("AVG(salary) DESC"), :job_title)
          .pluck(:country, :currency, :job_title, *salary_stats)
          .map { |country, currency, job_title, *stats| { country:, currency:, job_title:, **stats_hash(stats) } }
  end

  def top_paying_titles(limit: TOP_TITLES_LIMIT)
    medians = @scope.group(:country)
                    .select(:country, Arel.sql("#{MEDIAN} AS country_median"))

    @scope.joins("INNER JOIN (#{medians.to_sql}) medians ON medians.country = employees.country")
          .group(:job_title)
          .order(Arel.sql("pay_index DESC"), :job_title)
          .limit(limit)
          .pluck(
            :job_title,
            Arel.sql("COUNT(*)"),
            Arel.sql("COUNT(DISTINCT employees.country)"),
            Arel.sql("ROUND(AVG(employees.salary / medians.country_median)::numeric, 2) AS pay_index")
          )
          .map do |job_title, headcount, countries, pay_index|
            { job_title:, headcount:, countries:, pay_index: pay_index.to_f }
          end
  end

  private

  def salary_stats
    [
      Arel.sql("COUNT(*)"),
      Arel.sql("MIN(salary)"),
      Arel.sql("MAX(salary)"),
      Arel.sql("ROUND(AVG(salary), 2)"),
      Arel.sql(MEDIAN)
    ]
  end

  def stats_hash((headcount, min, max, average, median))
    { headcount:, min_salary: min.to_f, max_salary: max.to_f, average_salary: average.to_f, median_salary: median.to_f }
  end
end
