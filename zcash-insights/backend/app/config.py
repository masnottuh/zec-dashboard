"""
Zcash Insights Backend Configuration
"""
from pydantic_settings import BaseSettings
from typing import List
import os


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Zcash Node RPC
    zcash_rpc_url: str = "http://127.0.0.1:8232"
    zcash_rpc_user: str = "user"
    zcash_rpc_pass: str = "pass"
    
    # Database
    db_url: str = "postgresql+psycopg2://admin:securepass@localhost:5432/zcash_insights"
    
    # External APIs
    coingecko_api_key: str = ""
    
    # App Settings
    debug: bool = True
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    
    # CORS
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    
    # Redis
    redis_url: str = "redis://localhost:6379/0"
    
    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS origins from comma-separated string."""
        return [origin.strip() for origin in self.cors_origins.split(",")]
    
    @property
    def database_url(self) -> str:
        """Alias for db_url for backward compatibility."""
        return self.db_url
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = False


# Global settings instance
settings = Settings()
