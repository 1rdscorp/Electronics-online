-- LED blinker: a clock divider that toggles an output
-- every HALF clock cycles. On a 50 MHz board use
-- HALF => 25_000_000 for one blink per second; the
-- testbench uses a tiny value so the run stays short.
library ieee;
use ieee.std_logic_1164.all;

entity blinker is
  generic (HALF : positive := 4);
  port (
    clk, rst : in  std_logic;
    led      : out std_logic
  );
end entity blinker;

architecture rtl of blinker is
  signal count : integer range 0 to HALF - 1;
  signal state : std_logic;
begin
  process (clk)
  begin
    if rising_edge(clk) then
      if rst = '1' then
        count <= 0;
        state <= '0';
      elsif count = HALF - 1 then
        count <= 0;
        state <= not state;   -- toggle the LED
      else
        count <= count + 1;
      end if;
    end if;
  end process;

  led <= state;
end architecture rtl;
