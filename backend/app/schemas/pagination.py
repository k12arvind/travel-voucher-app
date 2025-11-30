from pydantic import BaseModel
from typing import List, Generic, TypeVar

T = TypeVar('T')

class PaginatedResponse(BaseModel, Generic[T]):
    """Generic paginated response with items and metadata"""
    items: List[T]
    total: int
    limit: int
    offset: int
    
    class Config:
        from_attributes = True
