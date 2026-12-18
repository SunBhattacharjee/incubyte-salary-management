# Builds the employee list: search, filters, sorting and pagination.
#
# The list never loads the whole table. Every request is a single indexed,
# paginated query plus a COUNT for the pager, whatever the filters.
class EmployeesQuery
  DEFAULT_PER_PAGE = 25
  MAX_PER_PAGE = 100
  SORTABLE_COLUMNS = %w[full_name job_title country salary hired_on created_at].freeze
  FILTERS = %i[country job_title department employment_type].freeze

  Result = Struct.new(:records, :page, :per_page, :total_count, keyword_init: true) do
    def total_pages
      (total_count.to_f / per_page).ceil
    end
  end

  def initialize(params, scope: Employee.all)
    @params = params
    @scope = scope
  end

  def call
    relation = sorted(filtered(searched(@scope)))
    total_count = relation.count
    records = relation.limit(per_page).offset((page - 1) * per_page).to_a

    Result.new(records:, page:, per_page:, total_count:)
  end

  private

  def searched(relation)
    term = @params[:q].to_s.strip
    return relation if term.empty?

    relation.where("employees.full_name ILIKE ?", "%#{Employee.sanitize_sql_like(term)}%")
  end

  def filtered(relation)
    FILTERS.reduce(relation) do |rel, key|
      value = @params[key].presence
      value ? rel.where(key => value) : rel
    end
  end

  def sorted(relation)
    column = SORTABLE_COLUMNS.include?(@params[:sort]) ? @params[:sort] : "full_name"
    direction = @params[:direction] == "desc" ? :desc : :asc
    # id as a tie-breaker keeps pages stable when many rows share a value.
    relation.order(column => direction, id: :asc)
  end

  def page
    [ @params[:page].to_i, 1 ].max
  end

  def per_page
    requested = @params[:per_page].to_i
    requested.positive? ? [ requested, MAX_PER_PAGE ].min : DEFAULT_PER_PAGE
  end
end
