from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

    openai_api_key: str
    openai_model: str = "gpt-4o-mini"
    brave_search_api_key: str = ""
    database_url: str = ""
    cors_origin: str = "http://localhost:3000"


settings = Settings()
