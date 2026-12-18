Rails.application.routes.draw do
  namespace :api do
    namespace :v1 do
      resources :employees, only: %i[index show create update destroy]
      get "lookups", to: "lookups#show"
      get "insights", to: "insights#show"
    end
  end

  get "up" => "rails/health#show", as: :rails_health_check
end
