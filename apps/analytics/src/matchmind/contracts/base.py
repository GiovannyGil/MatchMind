from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class ContractModel(BaseModel):
    """Base for internal NestJS <-> Python JSON contracts.

    Fields use snake_case in Python and camelCase on the wire, matching
    docs/api/internal-contracts.md.
    """

    model_config = ConfigDict(
        alias_generator=to_camel,
        populate_by_name=True,
        serialize_by_alias=True,
        extra="forbid",
    )
